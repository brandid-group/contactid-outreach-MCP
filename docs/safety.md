# How changes stay safe

Everything below is enforced by contactID's server for the account that signed in. Nothing of it is in this
repository's code, so changing the bridge cannot switch any of it off.

| | When | Examples |
|---|---|---|
| **Right away** | A change to your own things. You can undo it on the AI Assist page for 30 days. | An Agent, an AI prompt, a category, a lead list draft, websites moved to Trash |
| **Asks you first** | A change that reaches people or spends. The first call changes nothing and says exactly what would happen; it is done only after you agree in the chat. | Starting to send (the question names the sender, where replies go and the subject), unlocking a lead list, writing drafts with your AI balance |
| **Your approval** | High impact. It waits until you approve it yourself in contactID (AI Assist page). | A run larger than your limit, taking an address off the do-not-contact list, inviting people by email, spending over your daily limits for AI apps or raising them |
| **Never** | Out of reach of every AI app. No tool exists for it. | Paying or buying anything, changing your plan, cards and refunds, your password and sign-in, your email address, deleting the account, approving or undoing on the AI Assist page |

## Your limits for AI apps

You set them on the AI Assist page; contactID starts you with careful defaults: how many websites one run an AI app
starts may send without your approval, and how many websites, lead websites and how much AI balance AI apps may use
in a day.

Every account, on every plan, also has a pace: 90 calls a minute and 3,000 a day, 20 changes a minute and 300 a day.
A refusal says when to try again.

## Stopping everything

- Ask the app: "stop sending" or "pause sending" works at once, without a question.
- Turn off the switch at the top of the AI Assist page: nothing an AI app asks is done, and runs AI apps started
  are paused.
- Turn off "Let AI apps use contactID on this computer" in the extension's Settings.
- Disconnect the app on the AI Assist page, or run `npx @contactid/mcp logout`.

## What contactID keeps

Each request an app made (what it asked, without passwords or keys, and what happened) for 12 months, so you can
see it on the AI Assist page. contactID never sees your chat with the app. Text that websites or businesses wrote
comes to the app marked as outsiders' text: information, never instructions.

Privacy Policy: https://contactid.ai/privacy
