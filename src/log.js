// Everything the bridge says goes to stderr: stdout is the MCP protocol itself, one stray line there breaks the client.
// Nothing that is, or looks like, a key or a sign-in code is ever written, not even part of one.

const SECRET = [
  /\bcid_(?:at|rt|ac|ai)_[A-Za-z0-9_-]{6,}/g,                 // contactID keys and codes
  /\b(Bearer)\s+[A-Za-z0-9._~+/=-]{8,}/gi,                    // an Authorization header
  /\b(code|access_token|refresh_token|code_verifier|client_secret)=([^&\s"']{4,})/gi,
  /"(access_token|refresh_token|code|code_verifier)"\s*:\s*"[^"]*"/gi,
];

/** Text safe to show: every key, code and verifier replaced. */
export function redact(text) {
  let s = String(text ?? '');
  s = s.replace(SECRET[0], 'cid_[hidden]');
  s = s.replace(SECRET[1], '$1 [hidden]');
  s = s.replace(SECRET[2], '$1=[hidden]');
  s = s.replace(SECRET[3], '"$1":"[hidden]"');
  return s;
}

let quiet = false;
export function setQuiet(q) { quiet = !!q; }
export function log(...parts) { if (!quiet) process.stderr.write('[contactid-mcp] ' + redact(parts.join(' ')) + '\n'); }
/** Always shown (what the user must read: where to sign in, why it stopped). */
export function say(...parts) { process.stderr.write(redact(parts.join(' ')) + '\n'); }
