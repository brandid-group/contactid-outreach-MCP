# ChatGPT

ChatGPT connects to contactID directly, by its address. Apps that can change things need a ChatGPT Business,
Enterprise or Edu workspace, on the web. On Pro, ChatGPT can only look things up. Free and Plus cannot add custom apps.

1. Open **Settings**, then **Apps** (called Connectors in older versions), then **Advanced settings**. Turn on
   **Developer mode** (on Business, a workspace admin may need to allow it first).
2. Create an app: name it contactID, paste `https://contactid.ai/mcp`, and keep the sign-in on **OAuth**.
3. Sign in to contactID when asked, choose what ChatGPT may do, and press **Allow**.
4. In a chat, add contactID from the **+** menu and ask what you need.

ChatGPT changes its menus often: if yours look different, look for adding an app or connector by its address.

Codex (the CLI, its IDE extension and the ChatGPT desktop app share the setup):

```
codex mcp add contactid --url https://contactid.ai/mcp
codex mcp login contactid
```
