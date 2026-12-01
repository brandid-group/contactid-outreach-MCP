#!/usr/bin/env node
// docs/tools.md and docs/tools.json are written by the contactID server itself, from the list of tools a connected AI
// app reads. This script copies them here. No key is needed: the server publishes them for everybody.
//
//   node scripts/gen-tool-docs.js           write docs/tools.md and docs/tools.json
//   node scripts/gen-tool-docs.js --check   exit 1 when the files here differ from what the server says (the build)
//
// CONTACTID_SITE names another site (a staging server); the default is https://contactid.ai
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SITE = (process.env.CONTACTID_SITE || 'https://contactid.ai').replace(/\/+$/, '');
const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs');
export const HEADER = '<!-- Written by the contactID server (' + 'https://contactid.ai/ai-assist-tools.md' + '). Do not edit by hand: run "npm run docs:tools". -->\n\n';

async function get(file) {
  const res = await fetch(`${SITE}/${file}`, { headers: { accept: '*/*', 'user-agent': 'contactid-mcp-docs' } });
  if (!res.ok) throw new Error(`${SITE}/${file} answered ${res.status}`);
  return (await res.text()).replace(/\r\n/g, '\n');
}

export function filesFrom(md, json) {
  // the JSON as the server wrote it, checked to be JSON; a newline at the end like every text file here
  JSON.parse(json);
  return { 'tools.md': HEADER + md.replace(/\s+$/, '') + '\n', 'tools.json': json.replace(/\s+$/, '') + '\n' };
}

async function main() {
  const check = process.argv.includes('--check');
  let files;
  try { files = filesFrom(await get('ai-assist-tools.md'), await get('ai-assist-tools.json')); }
  catch (err) { console.error('Could not read the tool list from the server: ' + err.message); process.exit(2); }
  let stale = 0;
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(DOCS, name);
    let have = null;
    try { have = readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); } catch { have = null; }
    if (have === text) continue;
    if (check) { stale++; console.error(`docs/${name} is not what the server says. Run "npm run docs:tools" and commit the result.`); }
    else { mkdirSync(DOCS, { recursive: true }); writeFileSync(file, text); console.log(`wrote docs/${name}`); }
  }
  if (check && stale) process.exit(1);
  if (check) console.log('docs/tools.md and docs/tools.json are current.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
