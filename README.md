# contactID MCP

<!-- mcp-name: io.github.brandid-group/contactid-outreach-mcp -->

**contactID** sends your message through the contact form of every website on your list. This is its MCP server for
AI apps: connect Claude, ChatGPT, Cursor, VS Code, Claude Code, Codex or any MCP client, and run contact form
outreach in plain words. It finds businesses, prepares your lists and messages, and sends from your own computer,
with your yes for anything that reaches people or spends.

- MCP address: `https://contactid.ai/mcp` (remote MCP server, Streamable HTTP, sign-in with OAuth 2.1 and PKCE)
- 85 tools in 8 areas, 4 prompts. [Every tool](docs/tools.md)
- This repository: a small bridge for apps that only start local programs, the documentation, and ready
  configuration for each app. The contactID service itself is not open source ([what is and is not](#architecture)).

## Install in 30 seconds

**One line (Claude Code):**

```
claude mcp add --transport http contactid https://contactid.ai/mcp
```

**Claude Desktop** (`claude_desktop_config.json`), through the bridge:

```json
{
  "mcpServers": {
    "contactid": {
      "command": "npx",
      "args": ["-y", "@contactid/mcp"]
    }
  }
}
```

**Cursor** (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "contactid": { "url": "https://contactid.ai/mcp" }
  }
}
```

**VS Code** (`.vscode/mcp.json`, GitHub Copilot in Agent mode):

```json
{
  "servers": {
    "contactid": { "type": "http", "url": "https://contactid.ai/mcp" }
  }
}
```

The first time, contactID's own page opens in your browser: sign in and choose what the app may do. The app never
sees your password. No account yet? [Create one, the first 10 websites are free](https://contactid.ai/auth.html?mode=signup&utm_source=github&utm_medium=mcp&utm_campaign=readme_install).

More apps: [Claude Code](examples/claude-code.md), [ChatGPT and Codex](examples/chatgpt.md),
[Windsurf](examples/windsurf.json), [all files](examples/). In Claude on the web, desktop or mobile you can also add
`https://contactid.ai/mcp` as a custom connector (Customize, Connectors), with no file at all.

**Does your app connect to remote MCP servers by itself?** Then use the address and skip the bridge. The bridge
(`npx -y @contactid/mcp`) is for apps that only start local programs. Sign in ahead of time with
`npx @contactid/mcp login`, and check everything with `npx @contactid/mcp doctor`.

## Tools

| Area | Tools | What an app can do there |
|---|---|---|
| Find websites | 16 | Search businesses by kind and place, build lead lists, unlock them |
| Send lists and imports | 20 | Add and check websites, categories, retries, Trash, exports |
| Sending | 8 | Start, pause, resume and stop sending, sending settings |
| Agents | 12 | Who sends and what each message says, form details, saved answers |
| AI writing | 11 | AI prompts, AI personalization, drafts and samples |
| Results | 6 | What was sent, what failed and why, reports and exports |
| Account and usage | 6 | Profile, plan, balances, usage, limits for AI apps |
| Referrals | 2 | Your referral link, invitations |
| Every connected app | 4 | What the app may do, its own requests, tasks and recent actions |

The full list, with what each tool needs and whether it asks first: [docs/tools.md](docs/tools.md) (written by the
server itself, so it is always current). Access areas: [docs/scopes.md](docs/scopes.md).

## Things you can ask

Plain words work. The app picks the right contactID tools and tells you what it did.

- "Find plumbers in Denver with a contact form and show me how many there are."
- "Add these 20 websites to my Send lists and tell me which have no form."
- "Why did my last run fail on so many websites? What should I fix?"
- "Write a friendlier version of my Sales Agent's message and save it."
- "Pause sending on all my computers."
- "Export what I sent this week, with which websites showed a thank-you message."
- "Find dentists in Austin with 4+ stars and send them my spring offer."

## Permissions and safety

| | What happens | Examples |
|---|---|---|
| **Right away** | Changes to your own things. You can undo them for 30 days. | An Agent, an AI prompt, a category, a lead list draft, websites moved to Trash |
| **Asks you first** | Reaches people or spends: the app shows exactly what would happen and waits for your yes. | Starting to send, unlocking a lead list, writing drafts with your AI balance |
| **Your approval** | High impact: it waits until you approve it yourself in contactID. | A run larger than your limit, inviting people by email, spending over your daily limits for AI apps |
| **Never** | Out of reach of every AI app. | Paying or buying anything, your plan, cards and refunds, your password, your email address, deleting the account |

You choose what each app may do (View only, View and manage, or area by area), you can lower your daily limits for
AI apps, and you can disconnect an app at any time. An app on your computer starts at View only. Every request an
app made is listed on your AI Assist page. More: [docs/safety.md](docs/safety.md), [SECURITY.md](SECURITY.md).

## What needs your computer

contactID sends from the contactID Chrome extension on your own computer, so part of the tools need Chrome open
with the extension signed in, and "Let AI apps use contactID on this computer" on in its Settings.

| Area | Needs your computer? |
|---|---|
| Find websites, lead lists | No |
| Agents and messages (except their saved form answers) | No |
| AI writing, prompts | No |
| Results and reports | No |
| Account and usage | No |
| Adding, checking and changing websites in your Send lists | **Yes** |
| Sending (start, pause, resume, stop), sending settings | **Yes** |
| Saved answers to form questions | **Yes** |

A request made while your computer is away is not lost: it waits and is done when the computer is back (the tool
answers with a task id the app can follow). `npx @contactid/mcp doctor` shows whether a computer is ready.

## Credits and cost

Connecting an AI app costs nothing extra. What an app does counts the same as when you do it yourself: websites for
sending, lead websites for unlocking lead lists, your AI balance for drafts and AI samples. Your daily limits for AI
apps keep it in check. Plans and prices: [contactid.ai](https://contactid.ai/?utm_source=github&utm_medium=mcp&utm_campaign=readme_pricing#pricing).

## Sign up

[Create your contactID account](https://contactid.ai/auth.html?mode=signup&utm_source=github&utm_medium=mcp&utm_campaign=readme_signup): the first 10 websites are free, no card needed. Then install the Chrome extension and
add the MCP address to your AI app.

## How it compares

| | contactID MCP | Sending by hand | Email outreach tools | A browser automation MCP server |
|---|---|---|---|---|
| Reaches a business through its own contact form | Yes | Yes, one at a time | No, needs an email address | Possible, you script every site |
| Finds the form, fills it, handles pop-ups and CAPTCHAs | Yes | You do | Not applicable | You build and maintain it |
| Finds businesses by kind and place | Yes | Separate research | Separate tool or list | No |
| Reports what was sent and what failed, per website | Yes | Your own notes | For emails | Your own logs |
| Asks before anything reaches people or spends | Yes, built in | Not applicable | Varies | Up to your prompts |
| Runs from an AI app in plain words | Yes | No | Some | Yes |

Contact forms are not the right channel for everything: for a list of known email addresses an email tool is the
better fit.

## Architecture

```
 your AI app (Claude Desktop, Cursor, VS Code, ...)
        |  stdio: only for apps that start local programs
        v
 the bridge in this repository (npx -y @contactid/mcp)      open source, Apache-2.0
        |  HTTPS, your sign-in (OAuth 2.1 + PKCE); messages are carried unchanged
        v
 https://contactid.ai/mcp   the contactID MCP server         hosted by contactID, not in this repository
        |  the same rules, limits and prices as the dashboard
        v
 the contactID Chrome extension on your own computer         fills and sends the contact forms
```

Open source here: the bridge, the documentation, the examples and the script that copies the tool list. Not here:
the MCP server, finding businesses, AI writing, form filling, prices, credits and limits. Those run on contactID's
side for the account that signed in, so the bridge cannot change them. Apps that connect to remote MCP servers skip
the bridge and talk to `https://contactid.ai/mcp` directly.

## Troubleshooting

1. **No tools, or the first start times out:** sign in first with `npx @contactid/mcp login`, then start the app.
2. **"Not signed in" or "contactID ended this connection":** a connection ends when you disconnect it, after 30 days
   without use, or after 90 days. Run `npx @contactid/mcp login`. Signing in on a second computer ends the first one's
   connection.
3. **A tool answers with a task id, or no computer is online:** open Chrome with the contactID extension signed in
   and "Let AI apps use contactID on this computer" on.
4. **A tool is missing or refused:** the app was connected with less access. Change it on the AI Assist page.
5. **"Too many requests":** wait the time the answer names (90 calls a minute, 3,000 a day for each account).
6. **It worked before, and now every request fails ("Internal error" in ChatGPT, or 410):** the app was connected before
   November 18, 2026 with contactID's old address, which closed on December 2. Remove contactID in the app and add it
   again with `https://contactid.ai/mcp`. No access needs changing.

More: [docs/troubleshooting.md](docs/troubleshooting.md), the [guide](https://contactid.ai/ai-assist-guide?utm_source=github&utm_medium=mcp&utm_campaign=readme_guide), or `npx @contactid/mcp doctor`.

## Name and brand

The code in this repository is licensed under the [Apache License, Version 2.0](LICENSE). The license does not give
permission to use the names and marks "contactID" and "brandID": a fork may say it works with contactID, but may not
use the name contactID, its logo, or a name that could be confused with it, for its own product or service.

## Links

[Guide](https://contactid.ai/ai-assist-guide) · [Every tool](docs/tools.md) · [Security](SECURITY.md) ·
[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Privacy](https://contactid.ai/privacy) ·
[Terms](https://contactid.ai/terms) · [Issues](https://github.com/brandid-group/contactid-outreach-MCP/issues) ·
[npm](https://www.npmjs.com/package/@contactid/mcp) · MCP Registry name: `io.github.brandid-group/contactid-outreach-mcp`
