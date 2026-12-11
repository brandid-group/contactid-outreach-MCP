// The bridge itself: an MCP client on this computer speaks stdio, contactID speaks Streamable HTTP. Every message is
// carried across unchanged. Nothing is decided here: what a tool may do, what it costs and every limit are contactID's
// own, on its server, for the account that signed in.
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { SignInNeeded, Unreachable } from './oauth.js';
import { log, redact } from './log.js';
import { DEFAULT_URL } from './config.js';

const META_VERSION = 'io.modelcontextprotocol/protocolVersion';

/** The requests (messages with an id and a method) of a body the transport is about to send. */
export function requestsOf(body) {
  if (typeof body !== 'string') return [];
  try {
    const j = JSON.parse(body);
    return (Array.isArray(j) ? j : [j]).filter(m => m && typeof m === 'object' && m.method && m.id !== undefined && m.id !== null);
  } catch { return []; }
}

const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
const rpcError = (id, code, message, data) => ({ jsonrpc: '2.0', id, error: { code, message, ...(data !== undefined ? { data } : {}) } });

/**
 * An answer of the server that is not a normal MCP answer, as MCP errors for the requests that were sent, so the AI
 * app shows contactID's own words ("Too many requests. Wait 30 seconds.") and not a broken connection.
 */
export async function asRpcAnswer(res, requests) {
  if (res.ok || !requests.length) return res;
  let text = '';
  try { text = await res.text(); } catch { text = ''; }
  let body = null;
  try { body = JSON.parse(text); } catch { body = null; }
  const one = body && !Array.isArray(body) && body.error && typeof body.error === 'object' ? body.error : null;
  // 410: an address that is no longer in use (contactID's old one closed on December 2, 2026); say where it is now
  const why = res.status === 429 ? ' (too many requests; try again shortly)' : res.status === 410 ? `: this address is no longer in use. contactID's MCP address is ${DEFAULT_URL}` : '';
  const message = one && one.message ? String(one.message) : `contactID answered ${res.status}${why}.`;
  const code = one && Number.isInteger(one.code) ? one.code : -32000;
  const out = requests.map(r => rpcError(r.id, code, redact(message).slice(0, 2000), one && one.data !== undefined ? one.data : { http_status: res.status }));
  return json(out.length === 1 ? out[0] : out);
}

/**
 * The transport's fetch: adds the sign-in, renews it once when the server refuses it, and turns "cannot reach
 * contactID" into an answer the AI app can show (the bridge never dies of a lost connection).
 */
export function bridgeFetch(auth, baseFetch = fetch) {
  return async (input, init = {}) => {
    const requests = requestsOf(init.body);
    const headersWith = (token) => {
      const h = new Headers(init.headers || {});
      h.set('authorization', 'Bearer ' + token);
      h.set('user-agent', auth.userAgent || 'contactid-mcp');
      // a client that speaks the stateless protocol (no initialize) names its version and method in each message:
      // contactID wants the same in the headers
      if (requests.length === 1 && init.method === 'POST') {
        const m = requests[0];
        const v = m.params && m.params._meta && m.params._meta[META_VERSION];
        if (typeof v === 'string' && m.method !== 'initialize') {
          h.set('mcp-protocol-version', v);
          h.set('mcp-method', m.method);
          const name = m.params && (m.params.name || m.params.uri);
          if (typeof name === 'string' && /^(tools\/call|prompts\/get|resources\/read)$/.test(m.method)) h.set('mcp-name', /^[\x20-\x7E]*$/.test(name) ? name : `=?base64?${Buffer.from(name, 'utf8').toString('base64')}?=`);
        }
      }
      return h;
    };
    // said to the AI app as an answer to what it asked, in words that name the real reason
    const refuse = (message) => {
      log(message);
      if (!requests.length) return new Response(null, { status: 202 });
      const out = requests.map(r => rpcError(r.id, -32000, message));
      return json(out.length === 1 ? out[0] : out);
    };
    const words = (err) => redact(err && err.message ? err.message : String(err)).slice(0, 300);
    // 1. the sign-in (kept, renewed, or asked for now): a problem here is about the sign-in, not about the network
    const key = async (opts) => {
      try { return { token: await auth.accessToken(opts) }; } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        return { refused: refuse(err instanceof SignInNeeded || err instanceof Unreachable ? err.message : `contactID is not connected: ${words(err)}`) };
      }
    };
    // 2. the request itself: a failure here is the network or the server
    const send = async (token) => {
      try { return { res: await baseFetch(input, { ...init, headers: headersWith(token) }) }; } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        return { refused: refuse(`contactID could not be reached (${words(err)}). Check the internet connection and try again.`) };
      }
    };
    let k = await key();
    if (k.refused) return k.refused;
    let r = await send(k.token);
    if (r.refused) return r.refused;
    if (r.res.status === 401) {
      try { await r.res.arrayBuffer(); } catch { /* nothing to read */ }
      k = await key({ rejected: k.token });
      if (k.refused) return k.refused;
      r = await send(k.token);
      if (r.refused) return r.refused;
    }
    return asRpcAnswer(r.res, requests);
  };
}

/** Carry messages both ways until the client closes stdin. */
export async function runProxy({ url, auth, stdin = process.stdin, stdout = process.stdout, onClosed = null }) {
  const local = new StdioServerTransport(stdin, stdout);
  const remote = new StreamableHTTPClientTransport(new URL(url), { fetch: bridgeFetch(auth) });
  const initIds = new Set();
  let closed = false;

  local.onmessage = (m) => {
    if (m && m.method === 'initialize' && m.id !== undefined) initIds.add(m.id);
    remote.send(m).catch((err) => {
      log('could not send to contactID:', err && err.message ? err.message : String(err));
      if (m && m.method && m.id !== undefined && m.id !== null) local.send(rpcError(m.id, -32000, 'contactID could not be reached. Try again.')).catch(() => {});
    });
  };
  remote.onmessage = (m) => {
    // the version the server chose at initialize goes into the header of every later request (the SDK's own client
    // does the same); without it the server would answer in the oldest version it knows
    if (m && m.id !== undefined && initIds.has(m.id)) {
      initIds.delete(m.id);
      const v = m.result && m.result.protocolVersion;
      if (typeof v === 'string') { try { remote.setProtocolVersion(v); } catch { /* older SDK */ } }
    }
    local.send(m).catch(() => {});
  };
  remote.onerror = (err) => {
    const text = err && err.message ? err.message : String(err);
    // the server has no stream to open (it answers each request directly): the SDK notes that, it is not a failure
    if (!/405|Method Not Allowed|SSE/i.test(text)) log('connection to contactID:', text);
  };
  const stop = async () => {
    if (closed) return;
    closed = true;
    try { await remote.close(); } catch { /* closed */ }
    try { await local.close(); } catch { /* closed */ }
    // the client is gone: nothing is left to do, also when a sign-in still waits for its answer
    if (onClosed) onClosed();
  };
  local.onclose = stop;
  stdin.on('end', stop);
  stdin.on('close', stop);

  await remote.start();
  await local.start();
  return { stop };
}
