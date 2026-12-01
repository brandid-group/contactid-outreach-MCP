# Troubleshooting

Start with:

```
npx @contactid/mcp doctor
```

It says whether this computer is connected, what the app may do, and whether a computer is ready to send.

## 1. The app shows no contactID tools, or the first start times out

The first start waits for you to sign in. Sign in first, in a terminal, then start the app:

```
npx @contactid/mcp login
```

## 2. "Not signed in" or "contactID ended this connection"

A connection ends when you disconnect it in contactID, after 30 days without use, or after 90 days. Sign in again:
`npx @contactid/mcp login`.

contactID keeps one connection per app and account. Signing in with this bridge on a second computer ends the
connection of the first one; sign in there again when you are back. Several apps on the same computer (Claude
Desktop, Cursor, VS Code) share one sign-in and do not end each other.

## 3. A tool answers with a task id, or "no computer is online"

Sending, the Send lists, the sending settings and the saved form answers work in the contactID Chrome extension on
your own computer. Open Chrome with the extension signed in to the same account, and turn on "Let AI apps use
contactID on this computer" in its Settings (Sync and AI access). A request made while the computer is away waits
and is done when it is back; `check_task` follows it. After the first sign-in it can take up to 5 minutes until the
computer shows.

## 4. "This app may not use ..." or a tool is missing

You connected the app with less access than the tool needs. Open the AI Assist page in your dashboard and change
what the app may do, or disconnect and connect again. An app on your computer starts at View only.

## 5. "Too many requests"

Each account has a pace (90 calls a minute, 3,000 a day; 20 changes a minute). The answer says how long to wait.

## 6. The browser did not open

The address is printed in the terminal (or in your app's MCP log). Open it yourself. It only works on the computer
the bridge runs on.

## 7. Behind a company proxy, or the keychain asks every time

Set `HTTPS_PROXY` as your other tools need it. To keep the sign-in in a file only your user can read, set
`CONTACTID_MCP_KEYCHAIN=0`.

Still stuck: https://contactid.ai/ai-assist-guide or open an issue with the output of `doctor`.
