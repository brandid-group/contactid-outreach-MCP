# Claude Code

Claude Code connects to contactID directly (no bridge needed):

```
claude mcp add --transport http contactid https://contactid.ai/mcp
```

Then run `/mcp` in Claude Code, choose `contactid` and sign in in the browser that opens.
Add `--scope user` to the command to have contactID in every project.

Through the bridge instead (for example behind a setup that only allows local programs):

```
claude mcp add contactid -- npx -y @contactid/mcp
```
