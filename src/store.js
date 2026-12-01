// The sign-in of this user for one contactID address: where it is kept, and the lock around its renewal.
//
// contactID renews a connection's keys on every use of the renewal key and treats a renewal key used twice (after a
// minute) as stolen: it ends the connection. Several MCP clients on one computer (Claude Desktop, Cursor, VS Code) each
// start their own copy of this bridge and share this one sign-in, so a renewal is done by one copy at a time (the lock)
// and every copy reads the keys again before it renews (another copy may just have done it).
//
// Where: the operating system's keychain when it can be used (macOS Keychain, Windows Credential Manager, the Secret
// Service on Linux; through the optional @napi-rs/keyring), else a file only this user can read (mode 0600 in a 0700
// folder) in the user's own settings folder, never in a project folder.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { configDir } from './config.js';

const SERVICE = 'contactid-mcp';
const LOCK_STALE_MS = 30_000;
const sleep = (ms) => new Promise(ok => setTimeout(ok, ms));

/** One entry per MCP address, so a test server and the real one never share keys. */
export function accountOf(url) { return new URL(url).origin + new URL(url).pathname.replace(/\/+$/, ''); }
const fileKey = (url) => crypto.createHash('sha256').update(accountOf(url)).digest('hex').slice(0, 16);

async function keychain(env = process.env) {
  if (env.CONTACTID_MCP_KEYCHAIN === '0') return null;
  try {
    const mod = await import('@napi-rs/keyring');
    const Entry = mod.Entry || (mod.default && mod.default.Entry);
    return typeof Entry === 'function' ? Entry : null;
  } catch { return null; }
}

export class Store {
  /** dir: the settings folder; Entry: a keychain entry class, or null to use the file (tests pass their own). */
  constructor(url, { dir = configDir(), Entry = undefined, env = process.env } = {}) {
    this.url = String(url);
    this.account = accountOf(url);
    this.dir = dir;
    this.file = path.join(dir, `credentials-${fileKey(url)}.json`);
    this.lockFile = path.join(dir, `credentials-${fileKey(url)}.lock`);
    this._Entry = Entry;
    this._env = env;
    this._kind = null;
  }

  async _entry() {
    if (this._Entry === undefined) this._Entry = await keychain(this._env);
    if (!this._Entry) return null;
    try { return new this._Entry(SERVICE, this.account); } catch { return null; }
  }

  _ensureDir() {
    fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(this.dir, 0o700); } catch { /* Windows: the profile folder is the user's own */ }
  }

  /** Where the keys are right now: "keychain" or "file" (doctor shows it). */
  get kind() { return this._kind; }

  /** The stored sign-in ({ access_token, refresh_token, expires_at, scope, issuer, client_id }) or null. */
  async read() {
    const e = await this._entry();
    if (e) {
      try {
        const v = e.getPassword();
        if (v) { this._kind = 'keychain'; return JSON.parse(v); }
      } catch { /* not usable on this machine: the file below */ }
    }
    try {
      const v = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this._kind = 'file';
      return v && typeof v === 'object' ? v : null;
    } catch { return null; }
  }

  async write(tokens) {
    const text = JSON.stringify(tokens);
    const e = await this._entry();
    if (e) {
      try {
        e.setPassword(text);
        this._kind = 'keychain';
        try { fs.rmSync(this.file, { force: true }); } catch { /* none */ }
        return;
      } catch { /* the keychain refused (locked, no desktop session): the file below */ }
    }
    this._ensureDir();
    // written beside the file and moved over it, so a reader never sees half a file; only this user can read it
    const tmp = `${this.file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, text, { mode: 0o600, flag: 'wx' });
    try { fs.chmodSync(tmp, 0o600); } catch { /* Windows */ }
    fs.renameSync(tmp, this.file);
    this._kind = 'file';
  }

  async clear() {
    const e = await this._entry();
    if (e) { try { e.deletePassword(); } catch { /* nothing there */ } }
    try { fs.rmSync(this.file, { force: true }); } catch { /* none */ }
    this._kind = null;
  }

  /**
   * Run fn while no other copy of the bridge renews or signs in. The lock is a file made with "create only if it does
   * not exist"; one left by a copy that died is taken over after 30 seconds.
   */
  async withLock(fn, { waitMs = 120_000 } = {}) {
    this._ensureDir();
    const until = Date.now() + waitMs;
    for (;;) {
      try {
        const fd = fs.openSync(this.lockFile, 'wx', 0o600);
        fs.writeSync(fd, String(process.pid));
        fs.closeSync(fd);
        break;
      } catch (err) {
        if (err.code !== 'EEXIST') throw err;
        let age = 0;
        try { age = Date.now() - fs.statSync(this.lockFile).mtimeMs; } catch { continue; }
        if (age > LOCK_STALE_MS) { try { fs.rmSync(this.lockFile, { force: true }); } catch { /* another copy took it */ } continue; }
        if (Date.now() > until) throw new Error('Another contactID MCP process is signing in. Try again in a moment.');
        await sleep(150 + Math.floor(Math.random() * 150));
      }
    }
    const beat = setInterval(() => { try { const now = new Date(); fs.utimesSync(this.lockFile, now, now); } catch { /* gone */ } }, 10_000);
    beat.unref?.();
    this._held = true;
    try { return await fn(); } finally {
      clearInterval(beat);
      this.release();
    }
  }

  /** Give the lock back now (also when the program ends while it holds it, so no other copy has to wait for it). */
  release() {
    if (!this._held) return;
    this._held = false;
    try { fs.rmSync(this.lockFile, { force: true }); } catch { /* none */ }
  }
}
