# Changelog

All notable changes to this project are written here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Every release has a git tag `vX.Y.Z`.

## [0.1.0] - 2026-12-01

### Added

- The stdio bridge to the contactID MCP server (`npx -y @contactid/mcp`): messages are carried unchanged between an MCP
  client on this computer and `https://contactid.ai/mcp`.
- Sign-in on contactID's own page (OAuth 2.1 with PKCE, the answer on this computer). The sign-in is kept in the system's
  keychain when it can be used, else in a file only this user can read, in the user's settings folder.
- One sign-in shared by every MCP client on the computer, renewed by one process at a time.
- `login`, `logout` and `doctor` commands.
- Documentation: the tool list (written by the server itself), access areas, how changes stay safe, troubleshooting,
  and ready configuration for Claude Desktop, Claude Code, Cursor, VS Code, Windsurf and ChatGPT.

[0.1.0]: https://github.com/brandid-group/contactid-outreach-MCP/releases/tag/v0.1.0
