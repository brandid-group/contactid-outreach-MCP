# Access areas (scopes)

When an AI app connects, you choose on contactID's own page what it may do: **View only**, **View and manage**, or
**Custom** (area by area). An app that runs on your computer, like this bridge, starts at View only. You can change
an app's access or disconnect it at any time on the AI Assist page of your dashboard.

| Area | View | Change |
|---|---|---|
| Account and usage | `account:read`: your profile, plan, balances, usage and billing history | `account:write`: your profile, a message to contactID support, contactID's emails to you, your limits for AI apps |
| Agents | `agents:read`: who sends, what each message says, form details and saved answers | `agents:write`: create, edit, copy and delete Agents, save answers to form questions |
| AI writing | `ai:read`: your AI prompts, AI models, AI balance and AI requests | `ai:write`: AI prompts, AI spending budgets, AI personalization of an Agent, drafts and samples |
| Send lists and imports | `lists:read`: the websites in your Send lists, imports, categories, form questions | `lists:write`: add, move, retry, edit and delete websites, categories, imports |
| Sending | `sending:read`: whether contactID is sending, on which computer, your sending settings | `sending:write`: start, pause, resume and stop sending, sending settings |
| Find websites | `leads:read`: search businesses, your lead lists and saved searches | `leads:write`: lead lists, saved searches, unlocking a list with lead websites |
| Results | `results:read`: what was sent, what failed and why, reports and exports | none |
| Referrals | `referrals:read`: your referral link and rewards | `referrals:write`: invite people by email |

A change scope includes the view scope of its area.

Four look-ups work for every connected app whatever you allowed: what the app itself may do
(`get_account_overview`), its own requests waiting for your approval (`check_approval`), its own tasks (`check_task`)
and its own recent actions (`list_recent_ai_actions`).

Good to know: while an app may see your Send lists (`lists:read`), contactID keeps a copy of your Send lists in your
account so the app can read them. The copy stays until you delete it in the extension's Settings.

## Asking for less

By default the bridge asks for every area and you choose on contactID's page. To have it ask for less:

```
npx -y @contactid/mcp --scopes "leads:read,results:read"
```

The full list of tools with the area each belongs to: [tools.md](tools.md).
