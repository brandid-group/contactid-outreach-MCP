#!/usr/bin/env node
// contactid-mcp: lets an MCP client that only starts local programs (stdio) use contactID's MCP server.
//
//   npx -y @contactid/mcp            run the bridge (what an MCP client starts)
//   npx @contactid/mcp login         sign in to contactID in the browser, before adding it to an app
//   npx @contactid/mcp doctor        is it connected, what may the app do, is a computer ready to send
//   npx @contactid/mcp logout        end the connection and forget the sign-in on this computer
import { DEFAULT_URL, VERSION, MOVED_NOTE, serverUrl, scopesFrom, isRetired } from './config.js';
import { Store } from './store.js';
import { Auth } from './oauth.js';
import { runProxy } from './proxy.js';
import { doctor } from './doctor.js';
import { say, setQuiet, redact } from './log.js';

const HELP = `contactid-mcp ${VERSION}: use contactID from an AI app on this computer

Usage:
  npx -y @contactid/mcp [options]     run the bridge (an MCP client starts this)
  npx @contactid/mcp login            sign in to contactID in your browser
  npx @contactid/mcp doctor           check the connection, the access and your computer
  npx @contactid/mcp logout           end the connection and forget the sign-in here

Options:
  --scopes "lists:read,sending:read"  ask only for these areas (default: all; you choose on contactID's page what
                                      the app may do, and it starts at "View only")
  --url <address>                     the MCP address (default ${DEFAULT_URL})
  --quiet                             only say what you must read
  --version, --help

If your AI app can add a remote MCP server itself, you do not need this package: add ${DEFAULT_URL}
Guide: https://contactid.ai/ai-assist-guide`;

export function parseArgs(argv, env = process.env) {
  const out = { command: 'run', url: env.CONTACTID_MCP_URL || DEFAULT_URL, scopes: env.CONTACTID_MCP_SCOPES || '', quiet: false };
  const args = argv.slice();
  while (args.length) {
    const a = args.shift();
    if (a === 'login' || a === 'logout' || a === 'doctor') out.command = a;
    else if (a === '--help' || a === '-h') out.command = 'help';
    else if (a === '--version' || a === '-v') out.command = 'version';
    else if (a === '--quiet') out.quiet = true;
    else if (a === '--url') out.url = args.shift() || '';
    else if (a.startsWith('--url=')) out.url = a.slice(6);
    else if (a === '--scopes') out.scopes = args.shift() || '';
    else if (a.startsWith('--scopes=')) out.scopes = a.slice(9);
    else throw new Error(`Unknown option: ${a}\n\n${HELP}`);
  }
  return out;
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  let opts;
  try { opts = parseArgs(argv, env); } catch (err) { say(err.message); return 2; }
  if (opts.command === 'help') { say(HELP); return 0; }
  if (opts.command === 'version') { process.stdout.write(VERSION + '\n'); return 0; }
  setQuiet(opts.quiet);
  let url, scopes;
  try { url = serverUrl(opts.url); scopes = scopesFrom(opts.scopes); } catch (err) { say(err.message); return 2; }
  // settings that still name contactID's old address: the bridge works with the address of today, and says what to
  // change (always shown, also with --quiet: the settings stay wrong until the user changes them)
  const moved = isRetired(opts.url);
  if (moved) say(MOVED_NOTE);
  const store = new Store(url.toString(), { env });
  const open = env.CONTACTID_MCP_BROWSER === 'none' ? async () => false : undefined;

  if (opts.command === 'login') {
    const auth = new Auth({ url, store, scopes, ...(open ? { open } : {}) });
    try { await auth.login(); say('contactID is connected on this computer. Add it to your AI app now (see the README), or run: npx @contactid/mcp doctor'); return 0; }
    catch (err) { say('Not connected: ' + redact(err.message)); return 1; }
  }
  if (opts.command === 'logout') {
    await new Auth({ url, store, scopes, interactive: false }).logout();
    say('The sign-in on this computer is forgotten and the connection is ended at contactID.');
    return 0;
  }
  if (opts.command === 'doctor') {
    const auth = new Auth({ url, store, scopes, interactive: false });
    const r = await doctor({ url: url.toString(), auth, store, moved });
    process.stdout.write(r.lines.join('\n') + '\n');
    return r.ok ? 0 : 1;
  }

  const auth = new Auth({ url, store, scopes, ...(open ? { open } : {}) });
  auth.userAgent = `contactid-mcp/${VERSION} node/${process.versions.node}`;
  // the client closed: give the lock back if a sign-in still held it, and end
  await runProxy({ url: url.toString(), auth, onClosed: () => { store.release(); process.exit(0); } });
  return null; // keeps running until the client closes stdin
}

// run only as a program (a test imports parseArgs and main)
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';
const isMain = (() => { try { return realpathSync(process.argv[1] || '') === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  process.on('unhandledRejection', (err) => { say('contactid-mcp: ' + redact(err && err.message ? err.message : String(err))); });
  main().then((code) => { if (code !== null) process.exit(code); }, (err) => { say('contactid-mcp stopped: ' + redact(err && err.message ? err.message : String(err))); process.exit(1); });
}
