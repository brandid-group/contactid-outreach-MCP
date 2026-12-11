# Changelog

All notable changes to this project are written here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Every release has a git tag `vX.Y.Z`.

## [0.1.1] - 2026-12-11

### Fixed

- Settings that still name contactID's old MCP address (closed on December 2, 2026) no longer fail: the bridge uses
  `https://contactid.ai/mcp`, says on stderr (and in `doctor`) what to change in the settings, and asks for a new
  sign-in, as a sign-in made for the old address is refused.
- An answer 410 from the server (an address that is no longer in use) now says so and names the address to use,
  instead of only "contactID answered 410".
- The tests pass on Windows: a checkout there turned line ends into CRLF and one test read `.env.example` as if it
  had values. The repository now keeps LF line ends in every checkout (`.gitattributes`).

### Changed

- The tool list (`docs/tools.md`, `docs/tools.json`) is the server's of December 11, 2026: `get_sending_settings` and
  `update_sending_settings` now name the pace between websites (the wait between websites, breaks, an hourly limit).
- Troubleshooting (README, `docs/troubleshooting.md`, the ChatGPT example): an app connected before November 18, 2026
  fails on every request ("-32603: Internal error" in ChatGPT) until it is connected again with
  `https://contactid.ai/mcp`.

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

[0.1.1]: https://github.com/brandid-group/contactid-outreach-MCP/releases/tag/v0.1.1
[0.1.0]: https://github.com/brandid-group/contactid-outreach-MCP/releases/tag/v0.1.0
