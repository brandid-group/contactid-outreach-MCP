// Where the bridge connects and where it keeps its files. No business logic lives in this package: it carries
// messages between an MCP client on this computer and contactID's own MCP server, and holds the sign-in.
import os from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';

export const DEFAULT_URL = 'https://contactid.ai/mcp';
export const PACKAGE = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
export const VERSION = PACKAGE.version;
/** The path of the bridge's own client document on the server (its public client id: no secret exists). */
export const CLIENT_DOCUMENT_PATH = '/oauth/clients/contactid-mcp.json';
/** Every access area of contactID (the owner chooses on contactID's own page what the app really gets). */
export const SCOPES = ['account:read', 'account:write', 'agents:read', 'agents:write', 'ai:read', 'ai:write', 'lists:read', 'lists:write', 'sending:read', 'sending:write', 'leads:read', 'leads:write', 'results:read', 'referrals:read', 'referrals:write'];

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Hosts contactID's MCP server used before and that are closed now: contactid.brandid.app was the address until
 * November 18, 2026 and closed on December 2, 2026 (it answers 410 to everything, and the sign-ins made for it are
 * refused). Settings still naming one are sent to DEFAULT_URL instead (a new sign-in follows), with a note to change
 * them (MOVED_NOTE).
 */
export const RETIRED_HOSTS = ['contactid.brandid.app'];
export const MOVED_NOTE = `contactID's old MCP address closed on December 2, 2026, so this bridge uses ${DEFAULT_URL}. Change the address in your MCP settings (--url or CONTACTID_MCP_URL) to ${DEFAULT_URL}, or remove it.`;

/** Does this address name a host contactID no longer uses (RETIRED_HOSTS)? */
export function isRetired(value) {
  try { return RETIRED_HOSTS.includes(new URL(String(value)).hostname.toLowerCase()); } catch { return false; }
}

/**
 * The MCP address to use: https only, or http on this computer (development and tests). A sign-in key must never
 * travel over plain http to another machine, whatever a config file or a flag says.
 */
export function serverUrl(value) {
  let u;
  try { u = new URL(String(value || DEFAULT_URL)); } catch { throw new Error(`"${value}" is not an address. The contactID MCP address is ${DEFAULT_URL}`); }
  if (u.username || u.password) throw new Error('The MCP address may not contain a user name or a password.');
  // an address contactID closed: its sign-ins are refused and it answers nothing, so the address of today is used
  if (RETIRED_HOSTS.includes(u.hostname)) return new URL(DEFAULT_URL);
  const local = LOCAL.has(u.hostname);
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && local)) throw new Error(`The MCP address must start with https:// (got ${u.protocol}//${u.host}).`);
  u.hash = ''; u.search = '';
  return u;
}

/** scopes from --scopes "a,b c": only names contactID knows; none given means "ask for all, the owner decides". */
export function scopesFrom(value) {
  if (!value) return [];
  const asked = String(value).split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
  const unknown = asked.filter(s => !SCOPES.includes(s));
  if (unknown.length) throw new Error(`Unknown scope: ${unknown.join(', ')}. Known scopes: ${SCOPES.join(', ')}`);
  return [...new Set(asked)];
}

/**
 * The folder of this user's own settings, never the project folder (a key in a project folder ends up in a
 * repository): %APPDATA% on Windows, ~/Library/Application Support on macOS, $XDG_CONFIG_HOME or ~/.config elsewhere.
 * CONTACTID_MCP_HOME overrides it (tests, or a user who wants another place).
 */
export function configDir(env = process.env, platform = process.platform) {
  if (env.CONTACTID_MCP_HOME) return path.resolve(env.CONTACTID_MCP_HOME);
  const home = os.homedir();
  if (platform === 'win32') return path.join(env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'contactid-mcp');
  if (platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'contactid-mcp');
  return path.join(env.XDG_CONFIG_HOME || path.join(home, '.config'), 'contactid-mcp');
}
