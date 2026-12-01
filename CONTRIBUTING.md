# Contributing

Thank you for helping. This repository holds the bridge (`src/`), its documentation (`docs/`) and ready
configuration for MCP clients (`examples/`). The contactID service itself is not in this repository.

## Before you open a pull request

```
git clone https://github.com/brandid-group/contactid-outreach-MCP.git
cd contactid-outreach-MCP
npm install
npm run lint
npm test
npm run docs:check
```

- `docs/tools.md` and `docs/tools.json` are written by the contactID server itself
  (`https://contactid.ai/ai-assist-tools.md`). Never edit them by hand: run `npm run docs:tools`. The build fails when
  they differ from what the server says.
- Never commit a key, a token, a password or a real account's data, in a file or in a test. The build scans every
  change for secrets.
- The bridge carries messages. A change that decides something for the user (what a tool may do, a price, a limit)
  does not belong here: those are contactID's own, on its server.
- Keep everything the bridge prints on stderr free of keys and codes (`src/log.js`), and stdout for MCP messages only.

## Reporting a problem

Open an [issue](https://github.com/brandid-group/contactid-outreach-MCP/issues) with what you did, what you expected and what happened, your operating system, your MCP client and
the output of `npx @contactid/mcp doctor`. For a security problem see [SECURITY.md](SECURITY.md).

By contributing you agree that your contribution is licensed under the Apache License, Version 2.0.
