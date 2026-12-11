// Unit tests of the bridge: no network, no contactID account. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

import { serverUrl, scopesFrom, configDir, SCOPES, DEFAULT_URL, MOVED_NOTE, isRetired } from '../src/config.js';
import { redact } from '../src/log.js';
import { Store, accountOf } from '../src/store.js';
import { listenForCode, Auth, SignInNeeded } from '../src/oauth.js';
import { requestsOf, asRpcAnswer, bridgeFetch } from '../src/proxy.js';
import { parseArgs } from '../src/index.js';
import { doctor } from '../src/doctor.js';
import { filesFrom, HEADER } from '../scripts/gen-tool-docs.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cid-mcp-test-'));
const get = (url, headers = {}) => new Promise((ok, no) => { const u = new URL(url); http.get({ hostname: u.hostname, port: u.port, path: u.pathname + u.search, headers }, (res) => { let s = ''; res.on('data', c => s += c); res.on('end', () => ok({ status: res.statusCode, text: s, headers: res.headers })); }).on('error', no); });

test('the MCP address: https, or http on this computer only', () => {
  assert.equal(serverUrl().toString(), DEFAULT_URL);
  assert.equal(serverUrl('http://127.0.0.1:3001/mcp').host, '127.0.0.1:3001');
  assert.equal(serverUrl('http://localhost:3001/mcp#x').hash, '');
  for (const bad of ['http://example.com/mcp', 'http://127.0.0.1.evil.example/mcp', 'ftp://contactid.ai/mcp', 'https://user:pw@contactid.ai/mcp', 'not an address', 'javascript:alert(1)']) assert.throws(() => serverUrl(bad), bad);
});

test('scopes: only names contactID knows; none means "ask for all"', () => {
  assert.deepEqual(scopesFrom(''), []);
  assert.deepEqual(scopesFrom('lists:read, sending:read lists:read'), ['lists:read', 'sending:read']);
  assert.throws(() => scopesFrom('lists:read,admin:all'), /Unknown scope: admin:all/);
  assert.equal(SCOPES.length, 15);
});

test('the settings folder is the user\'s own, never the project folder', () => {
  assert.match(configDir({ APPDATA: 'C:\\Users\\a\\AppData\\Roaming' }, 'win32'), /Roaming.contactid-mcp$/);
  assert.match(configDir({}, 'darwin'), /Library.Application Support.contactid-mcp$/);
  assert.equal(configDir({ XDG_CONFIG_HOME: '/x/cfg' }, 'linux'), path.join('/x/cfg', 'contactid-mcp'));
  for (const p of ['win32', 'darwin', 'linux']) assert.ok(!configDir({}, p).startsWith(process.cwd() + path.sep));
});

test('nothing printed holds a key, a code or a verifier', () => {
  const dirty = 'access cid_at_AbCdEf0123456789xyz and cid_rt_Zz99887766554433 Authorization: Bearer abc.def-ghi_123456 http://127.0.0.1:5/callback?code=cid_ac_SECRETSECRET&state=ok {"refresh_token":"cid_rt_qqqqqqqqqqqq","access_token":"x1y2z3a4b5"} code_verifier=abcdefgh12345678';
  const clean = redact(dirty);
  for (const leak of ['AbCdEf0123456789xyz', 'Zz99887766554433', 'abc.def-ghi_123456', 'SECRETSECRET', 'qqqqqqqqqqqq', 'x1y2z3a4b5', 'abcdefgh12345678']) assert.ok(!clean.includes(leak), leak + ' in ' + clean);
  assert.ok(clean.includes('state=ok'), 'what is not a secret stays readable');
  // the sign-in address itself stays whole (it holds no key: a challenge, not the verifier)
  const url = 'https://contactid.ai/oauth/authorize?response_type=code&client_id=https%3A%2F%2Fcontactid.ai%2Foauth%2Fclients%2Fcontactid-mcp.json&code_challenge=AAAABBBBCCCCDDDD&code_challenge_method=S256&state=xyz';
  assert.equal(redact(url), url);
});

test('the sign-in file: only this user can read it, written whole, one per MCP address', async () => {
  const dir = tmp();
  const a = new Store('https://contactid.ai/mcp', { dir, Entry: null });
  const b = new Store('http://127.0.0.1:3001/mcp', { dir, Entry: null });
  assert.equal(await a.read(), null);
  await a.write({ access_token: 'A', refresh_token: 'R', expires_at: 1 });
  await b.write({ access_token: 'B' });
  assert.equal((await a.read()).access_token, 'A');
  assert.equal((await b.read()).access_token, 'B');
  assert.equal(a.kind, 'file');
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(a.file).mode & 0o777, 0o600);
    assert.equal(fs.statSync(dir).mode & 0o777, 0o700);
  }
  assert.ok(!fs.readdirSync(dir).some(f => f.endsWith('.tmp')));
  await a.clear();
  assert.equal(await a.read(), null);
  assert.equal((await b.read()).access_token, 'B');
  assert.equal(accountOf('https://contactid.ai/mcp/'), 'https://contactid.ai/mcp');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the keychain is used when it works, and the file when it does not', async () => {
  const dir = tmp();
  const vault = new Map();
  class Good { constructor(s, a) { this.k = s + '|' + a; } setPassword(v) { vault.set(this.k, v); } getPassword() { return vault.get(this.k) || null; } deletePassword() { vault.delete(this.k); } }
  class Locked { setPassword() { throw new Error('locked'); } getPassword() { throw new Error('locked'); } deletePassword() { throw new Error('locked'); } }
  const good = new Store('https://contactid.ai/mcp', { dir, Entry: Good });
  await good.write({ access_token: 'K' });
  assert.equal(good.kind, 'keychain');
  assert.ok(!fs.existsSync(good.file), 'no file beside the keychain');
  assert.equal((await good.read()).access_token, 'K');
  await good.clear();
  assert.equal(vault.size, 0);
  const locked = new Store('https://contactid.ai/mcp', { dir, Entry: Locked });
  await locked.write({ access_token: 'F' });
  assert.equal(locked.kind, 'file');
  assert.equal((await locked.read()).access_token, 'F');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('one copy renews at a time; a lock left by a copy that died is taken over', async () => {
  const dir = tmp();
  const s1 = new Store('https://contactid.ai/mcp', { dir, Entry: null });
  const s2 = new Store('https://contactid.ai/mcp', { dir, Entry: null });
  const order = [];
  const slow = s1.withLock(async () => { order.push('1 in'); await new Promise(ok => setTimeout(ok, 300)); order.push('1 out'); });
  await new Promise(ok => setTimeout(ok, 50));
  await Promise.all([slow, s2.withLock(async () => { order.push('2 in'); })]);
  assert.deepEqual(order, ['1 in', '1 out', '2 in']);
  fs.writeFileSync(s1.lockFile, '99999');
  const old = new Date(Date.now() - 120_000); fs.utimesSync(s1.lockFile, old, old);
  let ran = false;
  await s1.withLock(async () => { ran = true; });
  assert.ok(ran && !fs.existsSync(s1.lockFile));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the answer of the sign-in page: only this computer, only the sign-in that was started, only from contactID', async () => {
  const w = listenForCode({ state: 'state-123', issuer: 'https://contactid.ai', timeoutMs: 5000 });
  const port = await w.ready;
  const base = `http://127.0.0.1:${port}`;
  assert.equal((await get(base + '/callback?code=x&state=state-123', { host: 'evil.example' })).status, 403);
  assert.equal((await get(base + '/other?code=x&state=state-123')).status, 404);
  assert.equal((await get(base + '/callback?code=x&state=wrong')).status, 400, 'another state changes nothing');
  // a state of the same length in other characters (more bytes): refused like any other, and the listener goes on
  assert.equal((await get(base + '/callback?code=x&state=' + encodeURIComponent('\u00e9'.repeat(9)))).status, 400);
  assert.equal((await get(base + '/callback?state=' + 'a'.repeat(5000))).status, 400);
  const ok = await get(base + '/callback?code=the-code&state=state-123&iss=' + encodeURIComponent('https://contactid.ai'));
  assert.equal(ok.status, 200);
  assert.match(ok.headers['content-security-policy'], /default-src 'none'/);
  assert.ok(!ok.text.includes('the-code'), 'the page never shows the code');
  assert.equal(await w.result, 'the-code');

  const other = listenForCode({ state: 's2', issuer: 'https://contactid.ai', timeoutMs: 5000 });
  const p2 = await other.ready;
  const gone = assert.rejects(other.result, /another server than contactID/);
  await get(`http://127.0.0.1:${p2}/callback?code=x&state=s2&iss=${encodeURIComponent('https://evil.example')}`);
  await gone;

  const denied = listenForCode({ state: 's3', issuer: 'https://contactid.ai', timeoutMs: 5000 });
  const p3 = await denied.ready;
  const no = assert.rejects(denied.result, /did not allow/);
  await get(`http://127.0.0.1:${p3}/callback?error=access_denied&state=s3`);
  await no;

  const late = listenForCode({ state: 's4', issuer: 'https://contactid.ai', timeoutMs: 60 });
  await late.ready;
  await assert.rejects(late.result, SignInNeeded);
});

test('the sign-in never leaves the site the MCP address is on', async () => {
  const dir = tmp();
  const meta = (over) => ({ issuer: 'https://contactid.ai', authorization_endpoint: 'https://contactid.ai/oauth/authorize', token_endpoint: 'https://contactid.ai/oauth/token', response_types_supported: ['code'], code_challenge_methods_supported: ['S256'], ...over });
  const fake = (m) => async (input) => {
    const u = String(input);
    if (u.includes('oauth-protected-resource')) return new Response(JSON.stringify({ resource: 'https://contactid.ai/mcp', authorization_servers: ['https://contactid.ai'] }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('oauth-authorization-server') || u.includes('openid-configuration')) return new Response(JSON.stringify(m), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response('', { status: 404 });
  };
  const mk = (m) => new Auth({ url: 'https://contactid.ai/mcp', store: new Store('https://contactid.ai/mcp', { dir, Entry: null }), fetchFn: fake(m), interactive: false });
  assert.equal((await mk(meta({})).serverInfo()).metadata.token_endpoint, 'https://contactid.ai/oauth/token');
  await assert.rejects(mk(meta({ token_endpoint: 'https://evil.example/oauth/token' })).serverInfo(), /token_endpoint.*not on https:\/\/contactid\.ai/);
  await assert.rejects(mk(meta({ authorization_endpoint: 'https://contactid.ai.evil.example/oauth/authorize' })).serverInfo(), /authorization_endpoint/);
  await assert.rejects(mk(meta({ code_challenge_methods_supported: ['plain'] })).serverInfo(), /PKCE S256/);
  assert.equal(mk(meta({})).clientId, 'https://contactid.ai/oauth/clients/contactid-mcp.json');
  // not signed in and not allowed to open a sign-in (doctor): it says how to sign in, and opens nothing
  await assert.rejects(mk(meta({})).accessToken(), SignInNeeded);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a refused key is renewed once and the request sent again; the new key is the one used', async () => {
  const seen = [];
  const auth = { async accessToken({ rejected } = {}) { return rejected ? 'new-key' : 'old-key'; } };
  const f = bridgeFetch(auth, async (input, init) => { const k = init.headers.get('authorization'); seen.push(k); return k === 'Bearer new-key' ? new Response('{"jsonrpc":"2.0","id":1,"result":{}}', { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('{"error":"invalid_token"}', { status: 401 }); });
  const res = await f('https://contactid.ai/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
  assert.equal(res.status, 200);
  assert.deepEqual(seen, ['Bearer old-key', 'Bearer new-key']);
});

test('a server that cannot be reached, a refusal and a limit become answers the AI app can show', async () => {
  const auth = { async accessToken() { return 'k'; } };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'x' } });
  const down = await bridgeFetch(auth, async () => { throw new Error('getaddrinfo ENOTFOUND contactid.ai'); })('https://contactid.ai/mcp', { method: 'POST', body });
  const d = await down.json();
  assert.equal(d.id, 7);
  assert.match(d.error.message, /could not be reached/);
  const limited = await bridgeFetch(auth, async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Too many requests from this address. Wait 30 seconds.' } }), { status: 429 }))('https://contactid.ai/mcp', { method: 'POST', body });
  const l = await limited.json();
  assert.deepEqual([limited.status, l.id, l.error.message], [200, 7, 'Too many requests from this address. Wait 30 seconds.']);
  const html = await bridgeFetch(auth, async () => new Response('<html>502 Bad Gateway</html>', { status: 502 }))('https://contactid.ai/mcp', { method: 'POST', body });
  assert.match((await html.json()).error.message, /contactID answered 502/);
  // a notification has nobody to answer: nothing is made up, nothing throws
  const note = await bridgeFetch(auth, async () => { throw new Error('offline'); })('https://contactid.ai/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) });
  assert.equal(note.status, 202);
  // a problem of the sign-in is said as what it is, not as a lost connection
  const denied = await bridgeFetch({ async accessToken() { throw new Error('You did not allow the connection.'); } }, async () => { throw new Error('never called'); })('https://contactid.ai/mcp', { method: 'POST', body });
  assert.equal((await denied.json()).error.message, 'contactID is not connected: You did not allow the connection.');
  const none = await bridgeFetch({ async accessToken() { throw new SignInNeeded('Not signed in to contactID. Run: npx @contactid/mcp login'); } }, fetch)('https://contactid.ai/mcp', { method: 'POST', body });
  assert.equal((await none.json()).error.message, 'Not signed in to contactID. Run: npx @contactid/mcp login');
  assert.deepEqual(requestsOf('not json'), []);
  assert.equal((await asRpcAnswer(new Response('{}', { status: 200 }), [{ id: 1 }])).status, 200);
});

test('a message of the stateless protocol gets its version and method in the headers', async () => {
  let h = null;
  const f = bridgeFetch({ async accessToken() { return 'k'; } }, async (i, init) => { h = init.headers; return new Response('{"jsonrpc":"2.0","id":1,"result":{}}', { status: 200, headers: { 'content-type': 'application/json' } }); });
  await f('https://contactid.ai/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_account_overview', _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' } } }) });
  assert.deepEqual([h.get('mcp-protocol-version'), h.get('mcp-method'), h.get('mcp-name')], ['2026-07-28', 'tools/call', 'get_account_overview']);
  await f('https://contactid.ai/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) });
  assert.equal(h.get('mcp-method'), null, 'a client that started with initialize is left as it is');
});

test('settings that still name contactID\'s old address (closed on December 2, 2026) use the address of today and say what to change', async () => {
  const OLD = 'https://contactid.brandid.app/mcp';
  assert.equal(serverUrl(OLD).toString(), DEFAULT_URL);
  assert.equal(serverUrl('http://CONTACTID.BRANDID.APP/mcp/?x=1#y').toString(), DEFAULT_URL, 'any spelling, http too: never sent there');
  assert.throws(() => serverUrl('https://me:pw@contactid.brandid.app/mcp'), /user name or a password/);
  assert.ok(isRetired(OLD) && isRetired('https://contactid.brandid.app') && !isRetired(DEFAULT_URL) && !isRetired('https://staging.contactid.ai/mcp') && !isRetired('not an address'));
  assert.ok(MOVED_NOTE.includes(DEFAULT_URL) && !/brandid/.test(MOVED_NOTE) && !/[\u2013\u2014]/.test(MOVED_NOTE), MOVED_NOTE);
  assert.equal(parseArgs(['--url', OLD], {}).url, OLD, 'the command line keeps what was given; serverUrl decides');
  // doctor names it first, before anything is asked of the server
  const card = async () => new Response(JSON.stringify({ serverInfo: { name: 'contactid', title: 'contactID', version: '1.0.0' }, tools: [] }), { status: 200, headers: { 'content-type': 'application/json' } });
  const r = await doctor({ url: DEFAULT_URL, auth: {}, store: { async read() { return null; } }, fetchFn: card, moved: true });
  assert.equal(r.state, 'not_signed_in');
  assert.equal(r.lines[2], 'note  ' + MOVED_NOTE);
  const plain = await doctor({ url: DEFAULT_URL, auth: {}, store: { async read() { return null; } }, fetchFn: card });
  assert.ok(!plain.lines.some(l => l.startsWith('note')), 'nothing to say otherwise');
});

test('an address that is no longer in use (410) is said as that, with the address of today', async () => {
  const auth = { async accessToken() { return 'k'; } };
  const body = JSON.stringify({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_account_overview' } });
  const gone = await bridgeFetch(auth, async () => new Response('Gone', { status: 410, headers: { 'content-type': 'text/plain' } }))('https://contactid.ai/mcp', { method: 'POST', body });
  const g = await gone.json();
  assert.deepEqual([gone.status, g.id, g.error.code, g.error.data], [200, 9, -32000, { http_status: 410 }]);
  assert.equal(g.error.message, `contactID answered 410: this address is no longer in use. contactID's MCP address is ${DEFAULT_URL}.`);
  // contactID's own words win when it sends them
  const own = await bridgeFetch(auth, async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Its own words.' } }), { status: 410 }))('https://contactid.ai/mcp', { method: 'POST', body });
  assert.equal((await own.json()).error.message, 'Its own words.');
});

test('the command line', () => {
  assert.deepEqual(parseArgs([], {}), { command: 'run', url: DEFAULT_URL, scopes: '', quiet: false });
  assert.equal(parseArgs(['doctor', '--url', 'http://localhost:3001/mcp'], {}).url, 'http://localhost:3001/mcp');
  assert.equal(parseArgs(['--scopes=lists:read'], {}).scopes, 'lists:read');
  assert.equal(parseArgs([], { CONTACTID_MCP_URL: 'https://staging.contactid.ai/mcp' }).url, 'https://staging.contactid.ai/mcp');
  assert.throws(() => parseArgs(['--token', 'x'], {}), /Unknown option/);
});

test('the tool list is copied as the server wrote it', () => {
  const f = filesFrom('# contactID MCP tools\n\ntext\n\n', '{"tools":[]}\n\n');
  assert.equal(f['tools.md'], HEADER + '# contactID MCP tools\n\ntext\n');
  assert.equal(f['tools.json'], '{"tools":[]}\n');
  assert.throws(() => filesFrom('x', '<html>'));
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const md = fs.readFileSync(path.join(repo, 'docs', 'tools.md'), 'utf8');
  const json = JSON.parse(fs.readFileSync(path.join(repo, 'docs', 'tools.json'), 'utf8'));
  for (const t of json.tools) assert.ok(md.includes('`' + t.name + '`'), t.name);
  assert.equal(json.counts.tools, json.tools.length);
});

test('the README says what the tool list says (so a new tool makes the build ask for a new README line)', () => {
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const readme = fs.readFileSync(path.join(repo, 'README.md'), 'utf8');
  const cat = JSON.parse(fs.readFileSync(path.join(repo, 'docs', 'tools.json'), 'utf8'));
  assert.ok(readme.includes(`${cat.counts.tools} tools in ${cat.areas.filter(a => a.id !== 'always').length} areas, ${cat.counts.prompts} prompts`), 'the first lines of the README');
  for (const a of cat.areas) assert.ok(readme.includes(`| ${a.label} | ${a.tools} |`), `the README table: ${a.label} has ${a.tools} tools`);
  assert.ok(readme.includes(cat.links.mcp));
  assert.ok(readme.includes(`${cat.limits.calls_per_minute} calls a minute`));
  assert.ok(readme.includes('SECURITY.md') && fs.readFileSync(path.join(repo, 'SECURITY.md'), 'utf8').includes('security@mail.contactid.ai'));
});

test('the manifests agree with each other and hold no secret', () => {
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
  const srv = JSON.parse(fs.readFileSync(path.join(repo, 'server.json'), 'utf8'));
  assert.equal(pkg.mcpName, srv.name);
  assert.equal(pkg.version, srv.version);
  assert.equal(srv.packages[0].identifier, pkg.name);
  assert.equal(srv.packages[0].version, pkg.version);
  assert.equal(srv.remotes[0].url, DEFAULT_URL);
  assert.ok(srv.description.length <= 100);
  // one repository everywhere (npm provenance and trusted publishing compare package.json with the repository the
  // release runs in), and a registry name the GitHub organization that owns the repository can publish
  const owner = new URL(srv.repository.url).pathname.split('/')[1];
  assert.equal(pkg.repository.url, 'git+' + srv.repository.url + '.git');
  assert.equal(pkg.bugs.url, srv.repository.url + '/issues');
  assert.ok(srv.name.startsWith('io.github.' + owner + '/'), 'the registry name is in the namespace of ' + owner);
  assert.ok(fs.readFileSync(path.join(repo, 'README.md'), 'utf8').includes('mcp-name: ' + srv.name));
  for (const f of ['README.md', 'SECURITY.md', '.env.example', 'server.json', 'package.json', 'docs/tools.md', 'docs/scopes.md', 'docs/safety.md', 'docs/troubleshooting.md']) {
    const text = fs.readFileSync(path.join(repo, f), 'utf8');
    assert.ok(!/cid_(at|rt|ac)_[A-Za-z0-9_-]{8,}|sk_(live|test)_|-----BEGIN [A-Z ]*PRIVATE KEY|mongodb(\+srv)?:\/\/|contactid\.brandid\.app/.test(text), 'something that does not belong in ' + f);
    assert.ok(!/[\u2013\u2014]/.test(text), 'a long dash in ' + f);
  }
  // either line end: a Windows checkout (core.autocrlf) gives CRLF, and "NAME=\r" is still a name with no value
  const envLines = fs.readFileSync(path.join(repo, '.env.example'), 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l));
  assert.ok(envLines.length >= 3 && envLines.every(l => /^[A-Z_]+=$/.test(l)), 'names only, no values');
});
