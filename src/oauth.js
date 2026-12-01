// Signing in to contactID and keeping the sign-in alive. The OAuth steps themselves are the official MCP SDK's
// (discovery, the authorization address with PKCE, the code exchange, the renewal); this file decides when each
// happens, receives the code on this computer, and keeps one sign-in for every copy of the bridge (store.js).
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { discoverOAuthServerInfo, startAuthorization, exchangeAuthorization, refreshAuthorization } from '@modelcontextprotocol/sdk/client/auth.js';
import { CLIENT_DOCUMENT_PATH } from './config.js';
import { accountOf } from './store.js';
import { log, say, redact } from './log.js';

const SIGN_IN_WAIT_MS = 5 * 60_000;
const RENEW_BEFORE_MS = 60_000;

export class SignInNeeded extends Error {
  constructor(message) { super(message); this.name = 'SignInNeeded'; }
}
/** The server (or the network) did not answer: nothing is wrong with the sign-in. */
export class Unreachable extends Error {
  constructor(message) { super(message); this.name = 'Unreachable'; }
}

/** Open an address in the user's browser without a shell (an address is never handed to a command line to parse). */
export function openInBrowser(url) {
  const u = String(url);
  if (!/^https?:\/\//i.test(u)) return false;
  const [cmd, args] = process.platform === 'darwin' ? ['open', [u]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', u]]
      : ['xdg-open', [u]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true, shell: false });
    child.on('error', () => { /* no browser opener: the address is printed too */ });
    child.unref();
    return true;
  } catch { return false; }
}

const PAGE = (title, text) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#fafaf7;color:#1a1a1a}main{max-width:28rem;padding:2rem;text-align:center}h1{font-size:1.4rem}</style></head>
<body><main><h1>${title}</h1><p>${text}</p></main></body></html>`;

/**
 * A one-time listener on this computer for the answer of contactID's sign-in page. It listens on 127.0.0.1 only, takes
 * one answer that carries the state this sign-in started with, and closes.
 */
export function listenForCode({ state, issuer, timeoutMs = SIGN_IN_WAIT_MS }) {
  let settle;
  const result = new Promise((resolve, reject) => { settle = { resolve, reject }; });
  const server = http.createServer((req, res) => {
    try { answer(req, res); } catch { try { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('Bad request'); } catch { /* already answered */ } }
  });
  // whatever a request holds, the bridge goes on (a page on another site can send a request to this address)
  function answer(req, res) {
    const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" };
    const port = server.address() && server.address().port;
    // only this computer's own name for itself: a page on another site cannot use a made-up host name to reach it
    const host = String(req.headers.host || '');
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) { res.writeHead(403, headers); return res.end(PAGE('Not allowed', 'This address only answers this computer.')); }
    let u;
    try { u = new URL(req.url, `http://127.0.0.1:${port}`); } catch { res.writeHead(400, headers); return res.end(PAGE('Not found', '')); }
    if (req.method !== 'GET' || u.pathname !== '/callback') { res.writeHead(404, headers); return res.end(PAGE('Not found', 'Nothing here.')); }
    const q = u.searchParams;
    // compared as bytes of equal length (a state with other characters of the same length is simply not the same)
    const got = Buffer.from(String(q.get('state') || ''), 'utf8');
    const want = Buffer.from(state, 'utf8');
    const same = got.length === want.length && crypto.timingSafeEqual(got, want);
    if (!same) { res.writeHead(400, headers); return res.end(PAGE('This sign-in was not started here', 'Go back to your AI app and connect contactID again.')); }
    if (q.get('iss') && q.get('iss') !== issuer) {
      res.writeHead(400, headers); res.end(PAGE('The answer came from another address', 'Nothing was connected. Connect contactID again from your AI app.'));
      return settle.reject(new Error('The sign-in answer named another server than contactID. Nothing was connected.'));
    }
    if (q.get('error')) {
      const why = q.get('error') === 'access_denied' ? 'You did not allow the connection.' : String(q.get('error_description') || q.get('error')).slice(0, 300);
      res.writeHead(200, headers); res.end(PAGE('contactID was not connected', 'You can close this tab.'));
      return settle.reject(new Error(why));
    }
    const code = q.get('code');
    if (!code) { res.writeHead(400, headers); return res.end(PAGE('No sign-in code', 'Connect contactID again from your AI app.')); }
    res.writeHead(200, headers);
    res.end(PAGE('contactID is connected', 'You can close this tab and go back to your AI app.'));
    return settle.resolve(code);
  }
  server.on('clientError', (err, socket) => { try { socket.destroy(); } catch { /* gone */ } });
  const ready = new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
  const timer = setTimeout(() => settle.reject(new SignInNeeded('Nobody finished the contactID sign-in within 5 minutes. Run: npx @contactid/mcp login')), timeoutMs);
  timer.unref?.();
  const close = () => { clearTimeout(timer); try { server.close(); server.closeAllConnections?.(); } catch { /* closed */ } };
  result.then(close, close);
  return { ready, result, close };
}

export class Auth {
  /**
   * url: the MCP address. store: Store. scopes: [] asks for every area (the owner chooses on contactID's page).
   * open: opens an address in the browser (tests pass their own). interactive false: never opens a sign-in (doctor).
   */
  constructor({ url, store, scopes = [], open = openInBrowser, fetchFn = fetch, interactive = true }) {
    this.url = new URL(url);
    this.resource = accountOf(url);
    this.store = store;
    this.scopes = scopes;
    this.open = open;
    this.fetchFn = fetchFn;
    this.interactive = interactive;
    this._info = null;
    this._busy = null;
  }

  /** The bridge's public client id: a document on contactID's own address (there is no secret to keep). */
  get clientId() { return this.url.origin + CLIENT_DOCUMENT_PATH; }

  /** Where to sign in, read from the server and pinned to the address the user configured. */
  async serverInfo() {
    if (this._info) return this._info;
    let info;
    try { info = await discoverOAuthServerInfo(this.url, { fetchFn: this.fetchFn }); }
    catch (err) { throw new Unreachable(`contactID could not be reached (${redact(err && err.message ? err.message : String(err)).slice(0, 200)}). Check the internet connection and try again.`); }
    if (new URL(info.authorizationServerUrl).origin !== this.url.origin) throw new Error(`The sign-in is not on ${this.url.origin}. Nothing was sent.`);
    const meta = info.authorizationServerMetadata;
    if (!meta || !meta.authorization_endpoint || !meta.token_endpoint) throw new Error('contactID did not say where to sign in. Try again in a minute.');
    // every address of the sign-in stays on the site the MCP address is on: nothing read from the network can send
    // the user, the code or the keys to another site
    for (const k of ['issuer', 'authorization_endpoint', 'token_endpoint', 'revocation_endpoint']) {
      if (meta[k] && new URL(meta[k]).origin !== this.url.origin) throw new Error(`The sign-in address (${k}) is not on ${this.url.origin}. Nothing was sent.`);
    }
    if (!(meta.code_challenge_methods_supported || []).includes('S256')) throw new Error('The server does not offer the sign-in this bridge uses (PKCE S256).');
    this._info = { authorizationServerUrl: info.authorizationServerUrl, metadata: meta };
    return this._info;
  }

  _keep(tokens, issuer) {
    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      expires_at: Date.now() + Math.max(30, Number(tokens.expires_in) || 900) * 1000,
      scope: tokens.scope || null,
      issuer,
      client_id: this.clientId,
    };
  }

  /**
   * A key the server should accept. rejected: the key the server just refused (401), so it is never handed out again.
   * One renewal or sign-in at a time in this process (_busy) and across processes (the store's lock).
   */
  async accessToken({ rejected = null } = {}) {
    const kept = await this.store.read();
    const usable = kept && kept.access_token && kept.access_token !== rejected && kept.client_id === this.clientId && (kept.expires_at || 0) - Date.now() > RENEW_BEFORE_MS;
    if (usable) return kept.access_token;
    if (!this._busy) this._busy = this._renewOrSignIn(rejected).finally(() => { this._busy = null; });
    return this._busy;
  }

  async _renewOrSignIn(rejected) {
    return this.store.withLock(async () => {
      // another copy of the bridge may have renewed or signed in while this one waited for the lock
      const kept = await this.store.read();
      const mine = kept && kept.client_id === this.clientId ? kept : null;
      if (mine && mine.access_token && mine.access_token !== rejected && (mine.expires_at || 0) - Date.now() > RENEW_BEFORE_MS) return mine.access_token;
      if (mine && mine.refresh_token) {
        try {
          const { authorizationServerUrl, metadata } = await this.serverInfo();
          const fresh = await refreshAuthorization(authorizationServerUrl, { metadata, clientInformation: { client_id: this.clientId }, refreshToken: mine.refresh_token, resource: new URL(this.resource), fetchFn: this.fetchFn });
          const next = this._keep({ ...fresh, refresh_token: fresh.refresh_token || mine.refresh_token }, metadata.issuer);
          await this.store.write(next);
          return next.access_token;
        } catch (err) {
          const text = String((err && (err.errorCode || err.code || err.message)) || '');
          const ended = /invalid_grant|invalid_client|unauthorized_client|invalid_token/i.test(text) || /invalid_grant/i.test(String(err && err.message));
          if (err instanceof Unreachable) throw err;
          if (!ended) throw new Unreachable('contactID could not renew the sign-in right now (' + redact(err.message || String(err)).slice(0, 200) + '). Try again in a minute.');
          await this.store.clear();
          say('contactID ended this connection (it was disconnected in contactID, unused for 30 days, or 90 days old). Sign in again to go on.');
        }
      }
      if (!this.interactive) throw new SignInNeeded('Not signed in to contactID. Run: npx @contactid/mcp login');
      return this._signIn();
    });
  }

  /** The sign-in itself: contactID's own page in the browser, the answer on this computer, then the keys. */
  async _signIn() {
    const { authorizationServerUrl, metadata } = await this.serverInfo();
    const state = crypto.randomBytes(24).toString('base64url');
    const waiter = listenForCode({ state, issuer: metadata.issuer });
    try {
      const port = await waiter.ready;
      const redirectUrl = `http://127.0.0.1:${port}/callback`;
      const { authorizationUrl, codeVerifier } = await startAuthorization(authorizationServerUrl, {
        metadata, clientInformation: { client_id: this.clientId }, redirectUrl, state, resource: new URL(this.resource),
        ...(this.scopes.length ? { scope: this.scopes.join(' ') } : {}),
      });
      if (authorizationUrl.origin !== this.url.origin) throw new Error('The sign-in page is not on ' + this.url.origin + '. Nothing was opened.');
      say('');
      say('Sign in to contactID to connect this AI app. Your browser should open now. If it does not, open this address:');
      say('  ' + authorizationUrl.toString());
      say('You choose there what the app may do. The app never sees your password.');
      say('');
      await this.open(authorizationUrl.toString());
      const code = await waiter.result;
      const tokens = await exchangeAuthorization(authorizationServerUrl, { metadata, clientInformation: { client_id: this.clientId }, authorizationCode: code, codeVerifier, redirectUri: redirectUrl, resource: new URL(this.resource), fetchFn: this.fetchFn });
      const next = this._keep(tokens, metadata.issuer);
      await this.store.write(next);
      log('signed in to contactID; the sign-in is kept in the ' + (this.store.kind === 'keychain' ? "system's keychain" : 'settings folder of this user'));
      return next.access_token;
    } finally { waiter.close(); }
  }

  /** Sign in now (the login command), whatever is stored. */
  async login() { return this.store.withLock(() => this._signIn()); }

  /** End the connection at contactID and forget the keys here. */
  async logout() {
    const kept = await this.store.read();
    if (kept && (kept.refresh_token || kept.access_token)) {
      try {
        const { metadata } = await this.serverInfo();
        if (metadata.revocation_endpoint) {
          await this.fetchFn(metadata.revocation_endpoint, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: kept.refresh_token || kept.access_token, client_id: this.clientId }).toString() });
        }
      } catch { /* offline: the keys are forgotten here anyway, and the connection can be ended on the AI Assist page */ }
    }
    await this.store.clear();
  }
}
