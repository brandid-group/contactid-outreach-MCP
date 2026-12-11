// "doctor": is this computer connected to contactID, what may the app do, and can contactID send from a computer?
// It never opens a sign-in by itself and never changes anything.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { bridgeFetch } from './proxy.js';
import { VERSION, MOVED_NOTE } from './config.js';
import { redact } from './log.js';

const OK = 'ok  ', NO = 'FAIL', NOTE = 'note';

/** Returns { ok, lines, state } where state is connected | not_signed_in | sign_in_ended | unreachable. */
export async function doctor({ url, auth, store, fetchFn = fetch, moved = false }) {
  const lines = [];
  const put = (mark, text) => lines.push(`${mark}  ${text}`);
  const major = Number(process.versions.node.split('.')[0]);
  put(major >= 18 ? OK : NO, `Node.js ${process.versions.node}${major >= 18 ? '' : ' (version 18 or newer is needed)'}`);
  put(OK, `contactid-mcp ${VERSION}, MCP address ${url}`);
  if (moved) put(NOTE, MOVED_NOTE);

  // 1. can the server be reached at all (no sign-in needed for its public card)
  let card = null;
  try {
    const res = await fetchFn(new URL('/.well-known/mcp/server-card.json', url), { headers: { accept: 'application/json' } });
    if (res.ok) card = await res.json();
    put(res.ok ? OK : NO, res.ok ? `contactID answers: ${card.serverInfo ? card.serverInfo.title || card.serverInfo.name : 'MCP server'} ${card.serverInfo ? card.serverInfo.version : ''}, ${Array.isArray(card.tools) ? card.tools.length : '?'} tools` : `contactID answered ${res.status} for its server card`);
  } catch (err) {
    put(NO, `contactID could not be reached (${redact(err.message).slice(0, 160)}). Check the internet connection.`);
    return { ok: false, lines, state: 'unreachable' };
  }

  // 2. is there a sign-in, and does contactID still accept it
  const kept = await store.read();
  if (!kept || !kept.access_token) {
    put(NO, 'Not signed in on this computer. Run: npx @contactid/mcp login');
    return { ok: false, lines, state: 'not_signed_in' };
  }
  put(OK, `A sign-in is kept in the ${store.kind === 'keychain' ? "system's keychain" : 'settings folder of this user (a file only this user can read)'}`);

  const transport = new StreamableHTTPClientTransport(new URL(url), { fetch: bridgeFetch(auth, fetchFn) });
  const client = new Client({ name: 'contactid-mcp-doctor', version: VERSION }, { capabilities: {} });
  try {
    await client.connect(transport);
    const r = await client.callTool({ name: 'get_account_overview', arguments: {} });
    const d = r && r.structuredContent ? r.structuredContent : null;
    if (r && r.isError) throw new Error((r.content && r.content[0] && r.content[0].text) || 'contactID refused the request');
    put(OK, 'Signed in: contactID accepts the sign-in');
    if (d && d.this_app) {
      put(OK, `This app: ${d.this_app.name || 'contactID MCP'}, access: ${d.this_app.access || 'unknown'}${d.this_app.connection_ends_at ? `, the connection ends on ${String(d.this_app.connection_ends_at).slice(0, 10)} at the latest` : ''}`);
      const areas = d.this_app.areas;
      if (areas && typeof areas === 'object') {
        const words = Array.isArray(areas) ? areas.map(a => `${a.area || a.label || a.id}: ${a.access || a.level || ''}`.trim()) : Object.entries(areas).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : (v && (v.access || v.level)) || JSON.stringify(v)}`);
        if (words.length) put(NOTE, 'What the owner allowed: ' + words.join(', '));
      }
    }
    // 3. the owner's computer: contactID sends from the Chrome extension there
    const pcs = d && Array.isArray(d.computers) ? d.computers : null;
    if (!pcs) put(NOTE, 'This app may not see the computers (no access to Sending), so it cannot tell whether the extension is on.');
    else if (!pcs.length) put(NOTE, 'No computer has connected yet. Tools that work on your computer (sending, the Send lists, sending settings, saved form answers) need Chrome open with the contactID extension signed in. It can take up to 5 minutes after the first sign-in for a computer to show here.');
    else {
      const ready = pcs.filter(c => c.online && c.ai_allowed);
      for (const c of pcs.slice(0, 5)) put(c.online && c.ai_allowed ? OK : NOTE, `Computer "${c.name}": ${c.online ? 'online' : 'not online'}${c.ai_allowed ? '' : `, AI apps are off there (${String(c.ai_off_reason || 'switched off').replace(/_/g, ' ')})`}`);
      if (!ready.length) put(NOTE, 'No computer is online and open to AI apps right now: open Chrome with the contactID extension signed in, and turn on "Let AI apps use contactID on this computer" in its Settings. Everything else (finding businesses, lead lists, Agents, results) works without it.');
    }
    return { ok: true, lines, state: 'connected' };
  } catch (err) {
    const text = redact(err && err.message ? err.message : String(err));
    if (/Not signed in|sign in again|Sign in again|ended this connection/i.test(text)) {
      put(NO, 'The sign-in has ended (disconnected in contactID, unused for 30 days, or 90 days old). Run: npx @contactid/mcp login');
      return { ok: false, lines, state: 'sign_in_ended' };
    }
    put(NO, 'contactID did not accept the request: ' + text.slice(0, 300));
    return { ok: false, lines, state: 'unreachable' };
  } finally {
    try { await client.close(); } catch { /* closed */ }
  }
}
