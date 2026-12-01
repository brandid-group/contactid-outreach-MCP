# Security

## Reporting a vulnerability

Write to **security@mail.contactid.ai**. Please do not open a public issue for a security problem.

Include what you found, how to reproduce it, and what an attacker could do with it. If you found it in the contactID
service itself (the MCP server at `https://contactid.ai/mcp`, the sign-in, the dashboard, the Chrome extension) and not
in this repository, report it to the same address.

What you can expect:

- an answer from a person within 2 working days;
- an assessment, and what we plan to do, within 7 days;
- a fix or a mitigation for a confirmed problem as fast as its severity asks for, and credit in the release notes
  if you want it.

Please give us a reasonable time to fix a problem before you publish it, and do not use it to read or change data
that is not yours.

## What this package does with your sign-in

- You sign in on contactID's own page. This package never sees your password.
- It receives a key that works only for the contactID MCP address, lasts 15 minutes and is renewed while the
  connection lives. The connection ends after 90 days at the latest, after 30 days without use, or when you
  disconnect it in contactID (AI Assist page) or run `npx @contactid/mcp logout`.
- The key is kept in the system's keychain when it can be used (macOS Keychain, Windows Credential Manager, the
  Secret Service on Linux), else in a file only your user can read, in your user's settings folder. Never in a
  project folder.
- Nothing this package prints holds a key or a sign-in code. It sends data only to the MCP address you configured
  (https only).
- It contains no business logic: what a tool may do, what it costs and every limit are enforced by contactID's
  server for the account that signed in. Changing this package cannot give an app more than its owner allowed.

## Supported versions

The latest release is supported. Update with `npx -y @contactid/mcp@latest`.
