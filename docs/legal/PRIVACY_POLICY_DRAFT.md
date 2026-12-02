# Privacy Policy — DRAFT

> **Draft, not yet approved.** This text describes how the app actually handles data, as of the code on the `remediation/production-readiness` branch. It is not legal advice and has not been reviewed by a lawyer. Every item marked **[OWNER TO CONFIRM]** needs the owner's decision before it is published.

**Last updated:** [OWNER TO CONFIRM: date]
**Who runs this app:** [OWNER TO CONFIRM: name or organisation, country, contact email]

## What this app is

Bible Study is a web app for reading the Bible (World English Bible), listening to recorded Scripture and dramatized episodes, taking notes, studying together and asking an AI Study Guide questions.

## What we store and where

### On your device
- Your notes, highlights, bookmarks, studies, reading position, plans and practice progress are saved in your browser's storage, so the app works without an account.
- Small preferences (text size, sound on or off, the face you picked in Huddle) stay on the device.

### In our database (Supabase)
The app uses Supabase (database, sign-in and file storage). [OWNER TO CONFIRM: Supabase project region; the audit recorded AWS us-west-2, Oregon, USA.]

- **Guest accounts:** every visitor is given an anonymous guest account automatically, so your saved items can sync. It has no name or email.
- **Accounts:** if you create an account, we keep your email address, the name you give, and (if you sign in that way) your account photo address.
- **Your saved items:** notes, highlights, bookmarks, studies, study plans the Study Guide wrote for you, reading position, plan progress, practice results and Bible Boards, so they appear on your other devices.
- **Study together:** a shared study, its members, their display names and invite links. Everyone in a shared study can see and edit its canvas, and sees who is online.
- **Huddle (live quiz):** game codes, nicknames, the face you picked, answers and scores. Games end after 6 idle hours. [OWNER TO CONFIRM: how long ended games are kept.]
- **Notifications:** if you turn them on, the push address your browser gives us and the topics you chose.
- **Usage counts:** how many Study Guide messages, voice characters and pictures you used each day, to apply fair-use limits.
- **Analytics:** page views and named actions (for example "plan started"), linked to your account ID. We never record the text of your notes, questions or passages in analytics.

### With service providers who process data for us
| Provider | What they receive | Why |
|---|---|---|
| Supabase | everything in "In our database" | hosting the database, sign-in and files |
| Render [OWNER TO CONFIRM] | network requests (IP address, browser details) | hosting the website and server |
| DeepSeek | your Study Guide questions and the conversation, a short description of the page you are on (visible headings, buttons and card titles, which may include your own notes or a shared study's text), and for note help the passage and what you wrote | answering questions and helping write notes |
| ElevenLabs and Fish Audio | the text to be read aloud (for example a person's story) | making voice clips |
| xAI | the description of a picture you asked to have painted | painting pictures |
| Your browser's push service (Google, Apple, Mozilla or Microsoft) | an encrypted notification | delivering notifications |
| Google (Cast) | only when you cast Huddle to a TV | showing the game on the TV |

**DeepSeek** is a company based in the People's Republic of China, and data sent to it may be processed there. [OWNER TO CONFIRM: whether to keep this provider for all users, and what to tell users in the EU, UK and other regions.]

We do not sell your personal information and we do not use it for advertising.

## Things you make that become public
- Voice clips and painted pictures are stored by the app and served at addresses that anyone holding the link can open. Don't put private information in a picture description or in text you ask to have read aloud.

## How long we keep data
- **Your saved items:** until you delete them or delete your account.
- **Usage counts:** [OWNER TO CONFIRM: e.g. 13 months].
- **Analytics events:** [OWNER TO CONFIRM: e.g. 13 months]. When an account is deleted, its analytics events are kept without any link to the account.
- **Server logs:** kept by the host for [OWNER TO CONFIRM].
- **Backups:** may hold deleted data for [OWNER TO CONFIRM: the Supabase backup retention of the plan in use].

## Your choices and rights
- **See and export:** Notes & Saves → "Export my data" downloads your notes, highlights and bookmarks.
- **Delete your account:** Profile → "Delete account". This permanently removes your account and everything linked to it: notes, highlights, bookmarks, studies, plans, progress, notification devices, Huddle games you host, shared studies you own (for all their members) and pictures you had painted. It cannot be undone. Data still on your device stays until you clear it.
- **Notifications:** turn them off in Profile at any time.
- [OWNER TO CONFIRM: rights under the laws that apply to you (e.g. GDPR access, correction, objection, complaint to a supervisory authority; CCPA), and how to contact us to use them.]

## Children
[OWNER TO CONFIRM: minimum age (e.g. 13, or 16 in parts of the EU), and whether Huddle is used in classrooms or churches with children, which may need parental consent.]

## Security
Each person's data is protected by database row-level security, connections use HTTPS, and API keys stay on the server. No system is perfectly secure.

## Changes
We will update this page when the app changes how it handles data. [OWNER TO CONFIRM: how users are told about material changes.]

## Contact
[OWNER TO CONFIRM: contact email or form.]
