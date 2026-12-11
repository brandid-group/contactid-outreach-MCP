<!-- Written by the contactID server (https://contactid.ai/ai-assist-tools.md). Do not edit by hand: run "npm run docs:tools". -->

# contactID MCP tools

> Find websites, write messages with your Agents and send them through contact forms with the contactID Chrome extension.

This page lists every tool of the contactID MCP server (85: 36 view, 43 change, 6 delete). It is written by the server itself from the same list a connected AI app reads, so it is always current.

- MCP address: `https://contactid.ai/mcp` (Streamable HTTP, sign-in with OAuth 2.1 and PKCE)
- Guide: https://contactid.ai/ai-assist-guide
- Repository: https://github.com/brandid-group/contactid-outreach-MCP
- Limits for each account, on every plan: 90 calls a minute and 3,000 a day; 20 changes a minute and 300 a day.
- Never available to an AI app: Paying or buying anything, changing the plan, cards, refunds, top-ups, passwords, sign-in, the email address, deleting the account, the admin pages, and approving or undoing on the AI Assist page.

## How a change stays safe

- **Right away**: changes to the owner's own things. The owner can undo them on the AI Assist page for 30 days.
- **Asks first**: a change that reaches people or spends takes two calls. The first changes nothing and says what would happen; the second, after the user agrees, does it.
- **Waits for approval**: a change above the owner's limits waits until the owner approves it in contactID.

## What needs the owner's computer

contactID sends from the contactID Chrome extension on the owner's own computer. The Send lists, the sending settings, the saved form answers and the run live there, so the tools marked "computer: yes" need Chrome open, the extension signed in and "Let AI apps use contactID on this computer" on. Without it they answer with a task id and finish when the computer is back.

| Area | Tools | Need the computer | Access an owner can give |
|---|---|---|---|
| Every connected app | 4 | 0 | always |
| Account and usage | 6 | 0 | `account:read`, `account:write` |
| Agents | 12 | 2 | `agents:read`, `agents:write` |
| AI writing | 11 | 0 | `ai:read`, `ai:write` |
| Send lists and imports | 20 | 10 | `lists:read`, `lists:write` |
| Sending | 8 | 7 | `sending:read`, `sending:write` |
| Find websites | 16 | 0 | `leads:read`, `leads:write` |
| Results | 6 | 0 | `results:read` |
| Referrals | 2 | 0 | `referrals:read`, `referrals:write` |

## Every connected app

View: What the app may do, its own requests waiting for approval, its own tasks and its recent actions.

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `check_approval` | Follow up on a request of this app that waits for the owner's approval (status pending_approval, with an approval_id). | view | `approval_id` | no | no | no |
| `check_task` | Says how a task this app gave the owner's computer is going (add_websites, move_websites_to_trash, retry_websites, update_sending_settings...): waiting for the computer, being done (with progress), done (with the result) or not done... | view | `task_id` | no | no | no |
| `get_account_overview` | Start here. Shows what this app may do in this contactID account, the account (the owner's profile) and its plan, websites, lead websites and AI balance, the owner's limits for AI apps with what is left today, the computers that can... | view | nothing | no | no | no |
| `list_recent_ai_actions` | This app's own recent requests to contactID, newest first: what it looked up or changed, what was refused or limited, what waited for approval, what the owner approved, rejected or undid, and what contactID support did about this app... | view | nothing | no | no | no |

## Account and usage

View: See your profile, plan, balances, usage and billing history.
Change: Update your profile (while contactID is sending, it asks you first when your Agents follow it), write to contactID support (asks you first), stop contactID's emails to you (asks you first) and set the limits for AI apps (raising one waits for your approval).

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `get_credits_and_usage` | Shows the plan, websites (plan, extra and what is left this period), how many websites were sent and what they cost over the last days, lead websites and AI balance with their budgets, and optionally the plans on offer. | view | nothing | no | no | no |
| `list_billing_history` | The account's billing history, newest first: plan payments and plan changes, websites bought, bonuses and refunds, lead website packs and AI balance top-ups, with amounts, websites, discounts and refunds. | view | nothing | no | no | no |
| `contact_support` | Sends a message to the contactID support team from the account owner (their name and email go with it, and that it came through this AI app). Reaches people outside the account. | change | `topic`, `subject`, `message` | no | yes | yes |
| `set_ai_app_limits` | Sets the owner's limits for AI apps: websites per run, and websites, lead websites and AI balance per day (null: back to contactID's default). | change | nothing | no | no | yes |
| `stop_contactid_emails` | Stops contactID's emails to the owner: tips, onboarding, reminders (payment reminders too) and announcements, as the Unsubscribe link at the bottom of those emails does. | change | nothing | no | yes | no |
| `update_profile` | Changes the account owner's profile: first and last name, phone, company (name, job title, industry, website) and address (street, city, state, zip, country). | change | nothing | no | yes | yes |

## Agents

View: See your Agents: who sends, what each one says, the details it writes into forms and the answers saved for form questions; check a message, preview it on a website and see the message templates.
Change: Create, edit, copy and delete Agents and their form details (names, phone, company, address and more), choose the default one, and save or remove answers to the form questions an Agent could not answer.

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `check_message` | Checks a subject and message the way the extension's Agent tab does before anything is sent: Good, Fair or Needs work (a score out of 100) and what to fix: spam wording, more than two links, ALL CAPS, many exclamation marks, no... | view | `message` | no | no | no |
| `get_agent` | Shows one Agent: sender name, reply-to email, subject, the whole message with its {{variables}} and {PromptName} AI tags, AI personalization and model, the form details it writes (names, phone, company, address, social links and the... | view | `agent_id` | no | no | no |
| `list_agents` | Lists the account's Agents (default first): who sends, the reply-to address, the subject, the start of the message, whether AI personalization is on, the AI tags the message uses and any problem that stops an Agent from sending. | view | nothing | no | no | no |
| `list_message_templates` | Lists the 12 message templates of the extension's Agent tab ("Start from a template"), by kind of business: subject, message and the {{tags}} each uses, with the deliverability check of each. | view | nothing | no | no | no |
| `list_saved_answers` | Lists the answers to form questions saved on the owner's computer, as the extension's Agent tab shows them: for one Agent or every Agent, each question with its saved answers (the question as forms asked it and its question_key are... | view | nothing | yes | no | no |
| `preview_message` | Shows the message and the subject one website gets from an Agent, as the extension's "Preview on a site" shows it: its {a\|b} variations picked for that website, its {{tags}} filled with the Agent's details, the website's address and the... | view | `url` | no | no | no |
| `answer_form_questions` | Saves answers to questions contact forms asked that an Agent had no answer for (list_form_questions lists them with their question_key and choices), or takes saved answers off (remove: one answer, or the whole question;... | change | nothing | yes | yes | yes |
| `create_agent` | Creates an Agent: who sends (the sender's name and the reply-to email written into contact forms), the subject and the message (up to 2,000 characters, with {{variables}} and {PromptName} AI tags), and optionally its form details... | change | `name`, `sender_name`, `reply_to_email`, `subject`, `message` | no | no | no |
| `delete_agent` | Deletes an Agent: the extension stops using it (sends already made keep their history). | delete | `agent_id` | no | yes | yes |
| `duplicate_agent` | Makes a new Agent with everything of another one: sender, reply-to email, subject, message, variables and form details (as Duplicate does in the extension), for example to try another message with the same sender. | change | `agent_id` | no | no | no |
| `set_default_agent` | Makes an Agent the default: the one AI apps use when they name no Agent (start_sending, write_message_drafts, answer_form_questions), marked Default on the Agents page. | change | `agent_id` | no | no | no |
| `update_agent` | Changes an Agent: its label, sender's name, reply-to email, subject, message, variables and form details (phone, company, address, social links and the rest; an empty string clears one). | change | `agent_id` | no | yes | yes |

## AI writing

View: See your AI prompts, AI models and AI balance, and the AI requests paid from it.
Change: Create, edit and delete AI prompts, set your AI spending budgets, turn AI personalization on or off for an Agent, and write message drafts and AI samples with your AI balance (anything that may spend more asks you first; past your daily AI limit for AI apps it waits for your approval).

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `get_ai_overview` | Shows the AI balance and its budgets, what AI writing cost today, this week and this month (by model), the AI models with their prices and which one is the default, and the owner's daily AI limit for AI apps with what is left today. | view | nothing | no | no | no |
| `list_ai_prompts` | Lists the account's AI prompts (newest first) with the {PromptName} tag that uses each one in an Agent's message and which Agent's message uses it, and optionally the ready-made prompt templates that can be installed... | view | nothing | no | no | no |
| `list_ai_usage` | Lists the AI requests paid from the AI balance, newest first, as the AI wallet's Usage history shows them: when, the AI model, the AI prompt it was for, the tokens, what it cost, and whether it worked (with the error when not). | view | nothing | no | no | no |
| `create_ai_prompt` | Creates an AI prompt: a name and what the AI should write for each website. | change | `name`, `content` | no | no | no |
| `delete_ai_prompt` | Deletes an AI prompt. When Agents use its tag, those Agents stop sending until the tag is removed or the prompt comes back, so the delete is refused unless even_if_used is true. Happens right away; the owner can undo it for 30 days (the... | delete | `prompt_id` | no | no | no |
| `install_ai_prompt_template` | Adds one of contactID's ready-made AI prompts (a template from list_ai_prompts with include_templates) to the account, under the name given (refused when taken) or its suggested name (a free one is found when that is taken). | change | `slug` | no | no | no |
| `set_agent_ai_personalization` | Turns AI personalization on or off for one Agent, and optionally chooses its AI model. | change | `agent_id`, `on` | no | yes | no |
| `set_ai_spending_limits` | Sets the budgets that stop AI writing from spending the AI balance: per month, per day (each at least $0.10) and per AI request (at least $0.001), or null for none; and, for each, what happens when it is reached (when_reached: hard... | change | nothing | no | yes | no |
| `update_ai_prompt` | Changes an AI prompt's text or name. | change | `prompt_id` | no | yes | yes |
| `write_ai_sample` | Writes the {PromptName} AI tags of an Agent's message for one website, as the extension's "AI sample" in "Preview on a site" does: the message that website would get, with the AI's words in it (the Agent's AI personalization must be on,... | change | `url` | no | yes | yes |
| `write_message_drafts` | Writes three different outreach messages (each with a subject line) from a short brief, with contactID's AI writing, for contact forms: they use {{website_name}}, {{fullName}}, {{company}} and the variables named in available_tags, so... | change | `brief` | no | yes | yes |

## Send lists and imports

View: See the websites in your Send lists (and export your Send lists), your imports, categories and form questions. While an app may see them, contactID keeps a copy of your Send lists in your account so the app can read them (it stays after the app is gone, until you delete it in Settings).
Change: Add and check websites (also from your lead lists), move them to Trash or back, retry them, change an address, a personal message, merge fields or a category, delete from Trash (asks you first; many in one day wait for your approval), answer the Send lists questions, and manage imports, categories and the account copy of your Send lists (deleting the copy waits for your approval).

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `export_send_lists` | Gives the websites of the Send lists as CSV text (or JSON rows) the user can save or paste into a spreadsheet, as the extension's Export and the account copy's Download do: every list or one (queued, sent, failed, no_form, trash), a... | view | nothing | no | no | no |
| `get_send_lists` | Shows the Send lists: how many websites are Queued, Sent, Failed, No form and in Trash (optionally per category), the categories, the import being checked, whether the lists are copied to the account (needed to read websites one by... | view | nothing | no | no | no |
| `get_website` | Shows one website of the Send lists in full: its list, category, Agent, dates and attempts, its whole personal message and merge fields, and from the website the error or confirmation it showed and each form question that was left... | view | `url` | no | no | no |
| `list_form_questions` | Lists the questions contact forms asked that the Agent had no answer for (so those websites failed), grouped by question, with the kind of answer and the choices the forms offered, how many websites asked and a few of them; the... | view | nothing | no | no | no |
| `list_imports` | Lists the imports of websites into the Send lists: the one being checked now (a computer opens each website to find its contact form and adds it to Queued, or to No form) and the earlier ones, with how many websites each had, how far it... | view | nothing | no | no | no |
| `list_websites` | Lists the websites of one Send list (Queued by default; or Sent, Failed, No form, Trash), most recently changed first, optionally of one category or matching an address. | view | nothing | no | no | no |
| `add_lead_list_to_send_lists` | Adds the websites of an unlocked lead list to the Send lists: each one is checked on the owner's computer (a known contact page goes straight to Queued) and its business details become merge fields ({{lead_name}}, {{lead_city}}...). | change | `list_id` | yes | yes | yes |
| `add_websites` | Adds websites to the Send lists: contactID checks each one on the owner's computer (finds its contact form) and puts it in Queued, or in No form when there is none. | change | `websites` | yes | yes | yes |
| `answer_send_lists_question` | Answers the question the extension asks about the Send lists on a computer (get_sending_status shows the question; nothing is sent until it is answered), as its buttons on the Send tab: websites added while another contactID account was... | change | `answer` | yes | yes | yes |
| `control_import` | Pauses an import that is being checked (it can be resumed), resumes a paused one (the computer checks the rest), or cancels one (the websites not checked yet are dropped: asks the user first). | change | `import_id`, `action` | yes | yes | yes |
| `create_category` | Creates a category for the Send lists (websites are grouped by category when they are added; quick_select shows it as a one-click choice in the extension). | change | `name` | no | no | no |
| `delete_category` | Deletes a category from the list of categories. | delete | `category_id` | no | no | no |
| `delete_websites` | Deletes websites from Trash for good: the ones named (urls; only websites in Trash: move_websites_to_trash first), or the whole Trash (select, a category if you like), as the Send tab's Empty trash. | delete | nothing | yes | yes | yes |
| `edit_websites` | Changes websites not sent yet (Queued, Failed, No form) on the owner's computer: the ones named (urls) or a list (select, a category if you like; 100 a call). | change | nothing | yes | yes | yes |
| `move_websites_to_trash` | Moves websites of the Send lists to Trash (they are not sent; Trash keeps them until deleted): the ones named (urls), or a whole list (select: Queued, Failed, No form or Sent, a category if you like, 500 a call), as the Send tab's Trash... | change | nothing | yes | no | no |
| `replace_website_address` | Replaces the address of a website not sent yet (Queued, Failed or No form) with a new one, for example its real contact page. | change | `url`, `new_url` | yes | yes | yes |
| `restore_websites` | Puts websites from Trash back in the Send lists: the ones named (urls), or the whole Trash (select, a category if you like, 500 a call). | change | nothing | yes | yes | yes |
| `retry_websites` | Gives websites another try: the ones named (urls), or a whole list (select: Failed, No form, or Sent with send_again_to_sent; a category if you like; 500 a call), as the Send tab's Retry. | change | nothing | yes | yes | yes |
| `set_send_lists_account_copy` | Turns on or off the copy of the Send lists in the contactID account (the lists come back on another computer or after a reinstall, and AI apps can read the websites one by one). | change | `on` | no | yes | yes |
| `update_category` | Renames a category or changes whether it is a one-click choice. | change | `category_id` | no | no | no |

## Sending

View: See whether contactID is sending, on which computer, how far it got, and your sending settings.
Change: Start, pause, resume and stop sending on your computer (starting and resuming ask you first; large runs wait for your approval), close a website being sent, and change your sending settings: Sending pace, filters and the do-not-contact list, never how fast it sends.

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `get_sending_settings` | Shows the sending settings of a computer: the daily limit, the sending hours, the pace between websites (the wait between one website and the next, breaks after a number of websites, an hourly limit and the wait before another page of... | view | nothing | yes | no | no |
| `get_sending_status` | Shows whether contactID is sending and on which computer: each computer of the account (online, whether AI apps may use it, the extension version) with what it last reported (sending, paused or waiting and why, how far the run got, the... | view | nothing | no | no | no |
| `close_website_being_sent` | Closes one website that is being sent right now on the owner's computer (its tab closes), like the close button on its card in the extension: for a website that is stuck. | change | `url` | yes | no | no |
| `pause_sending` | Pauses sending on the owner's computer (every computer that is sending, or the one named): the websites being sent at that moment finish, the others stay Queued. | change | nothing | yes | no | no |
| `resume_sending` | Resumes a run that is paused on the owner's computer (paused there or by pause_sending, or stopped because the websites or the AI balance ran out). Reaches people outside the account. | change | nothing | yes | yes | yes |
| `start_sending` | Starts sending the Queued websites from the owner's computer: contactID opens each one, fills its contact form with the Agent's details and message, and sends it (or with several Agents in an A/B split test: split; or each category with... Reaches people outside the account. | change | nothing | yes | yes | yes |
| `stop_sending` | Stops sending on the owner's computer (every computer that is sending, or the one named), like the Stop button in the extension: the tabs being sent close and those websites go back to Queued with the rest (nothing is deleted). | change | nothing | yes | no | no |
| `update_sending_settings` | Changes sending settings of a computer: the daily limit (0 = none), the sending hours, the pace between websites (the wait between one website and the next, breaks, an hourly limit, the wait before another page of the same website;... | change | nothing | yes | yes | yes |

## Find websites

View: Search businesses, see your lead lists, saved searches and lead websites.
Change: Create, edit and archive lead lists, create and delete saved searches, make lead lists from your own businesses (Enrich my file), and unlock lead lists with lead websites (asks you first; past your daily limit it waits for your approval).

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `find_businesses` | Counts the businesses of some kinds in some places (free): either describe them in words (description, for example "dentists in Austin, Texas"; contactID reads it into categories and places) or give country_code, business_types and... | view | nothing | no | no | no |
| `get_lead_credits` | Shows the lead websites: available now, the plan's monthly allowance and what is left of it, lead websites bought, those held for unlocks running now, whether automatic top-up is on, the packs on offer, and the latest movements. | view | nothing | no | no | no |
| `get_lead_list` | Shows one lead list: its selection (places, kinds, quantities), filters, state, unlock progress and lead websites; for a list made from the owner's own file, each row with what was found for it; and once unlocked its businesses page by... | view | `list_id` | no | no | no |
| `get_lead_options` | Looks up what a search in Find websites can use: business_types (Google Maps categories, by a word), places (cities, states or counties of a country, by a word), popular_cities of a country, or search_options (the countries covered, the... | view | `what` | no | no | no |
| `list_lead_lists` | Lists the lead lists (newest first, 25 a page): drafts, lists being unlocked, unlocked lists ready for the Send lists, lists already added, failed and archived ones, with their size, delivered businesses and lead websites held or used. | view | nothing | no | no | no |
| `list_saved_searches` | Lists the saved Find websites searches (newest first): their places, kinds of business, filters and the counts found when last run. | view | nothing | no | no | no |
| `check_new_places` | Makes a lead list draft from a saved search that skips every business the account already holds (free until unlocked), up to per_place businesses per place (default 100). | change | `search_id` | no | no | no |
| `create_lead_list` | Saves a lead list draft: per place, the kinds of business and how many businesses to get (free; nothing is unlocked or spent). | change | `country_code`, `selection` | no | no | no |
| `create_lead_list_from_file` | Enrich my file: makes a lead list draft from the owner's own businesses, by website or by phone number (free; nothing is spent). | change | `match_by` | no | no | no |
| `delete_lead_list` | Archives a lead list (hidden from the lists; its businesses stay held, nothing is refunded or deleted). | delete | `list_id` | no | no | no |
| `delete_saved_search` | Deletes a saved Find websites search (lead lists made from it stay). | delete | `search_id` | no | no | no |
| `duplicate_lead_list` | Makes a draft copy of a lead list (its selection and filters; free). | change | `list_id` | no | no | no |
| `rerun_lead_list` | Makes a draft with the same places and kinds as a lead list that skips every business the account already holds, so unlocking it brings only new ones (free until unlocked). | change | `list_id` | no | no | no |
| `save_search` | Saves a Find websites search (country, kinds of business, places, filters) under a name, to run again later (check_new_places makes a draft of businesses not held yet). | change | `name`, `country_code`, `business_types`, `places` | no | no | no |
| `unlock_lead_list` | Gets the businesses of a lead list draft (or of one whose unlock failed) for lead websites: one lead website per business delivered with a website (a list made from the owner's own file: one per row matched); those not used are given back. | change | `list_id` | no | yes | yes |
| `update_lead_list` | Changes a lead list: its name; while it is a draft, its selection (places, kinds, quantities); once unlocked, which of its businesses to leave out (exclude) or take back (include), by business_id from get_lead_list. | change | `list_id` | no | no | no |

## Results

View: See what was sent, what failed and why, import reports and exports.

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `check_already_contacted` | Checks up to 500 websites or domains against everything this account sent successfully: for each, whether it was contacted, how many times and when last (matched by domain, so contact.acme.com counts for acme.com). | view | `websites` | no | no | no |
| `export_results` | Gives up to 500 rows of results as CSV text (or JSON rows) that the user can save or paste into a spreadsheet: sent, failed, checked or no_form websites, with a date range and an address filter. | view | nothing | no | no | no |
| `get_import_report` | Shows what happened to the websites of one import (import_id from list_imports): how many got a contact form (added to Queued), how many failed and why in plain words with examples, how many wait or are being checked, and optionally its... | view | `import_id` | no | no | no |
| `get_results_overview` | Summarizes results over a date range (default: everything): websites checked and how many had no contact form, messages sent and failed with the success rate, why sends failed (top reasons), sends per day, which hours (UTC) and weekdays... | view | nothing | no | no | no |
| `get_website_result` | Shows one send (result_id from list_sent_websites) in full: the website, its result and whether it confirmed, the error, how long it took, each form field with whether it was filled and with what, the captcha, and the technical timings. | view | `result_id` | no | no | no |
| `list_sent_websites` | Lists websites by result, newest first: sent (with whether the website confirmed it), failed (with the error), checked when imported, or no_form (no contact form found or the website did not open). | view | nothing | no | no | no |

## Referrals

View: See your referral link and rewards.
Change: Invite people by email (waits for your approval).

| Tool | What it does | Access | Needs | Computer | Asks first | May wait for approval |
|---|---|---|---|---|---|---|
| `get_referrals` | Shows the owner's referral link and code, what the program gives (free websites for the person invited and for the owner when they become active or pay), how many were invited, became active and paid, the websites earned, the latest... | view | nothing | no | no | no |
| `send_referral_invites` | Emails contactID's referral invitation (from contactID, with the owner's name and referral link) to up to 10 people. Reaches people outside the account. | change | `emails` | no | no | yes |

## Prompts

- `find_and_contact_businesses`: Find businesses of one kind in a place, build a lead list, and send them a message through their contact forms (asks before spending lead websites and before sending).
- `results_report`: Summarize what was sent, what failed and why, and suggest what to fix next.
- `set_up_an_agent`: Create or improve the Agent that sends my messages: who sends, what the message says, and AI personalization.
- `tidy_send_lists`: Find duplicates, websites without a contact form and old failures in my Send lists, and suggest a cleanup.
