# Learn Systems

Open **Today** to resume, **Practice** to revisit due questions or explain an answer to the tutor, and **Labs** to pick up computer experiments you saved on your phone. Reading, quiz results, lab steps and notes sync independently. Review gaps after independent recall are 1, 3, 7, 14 and 30 days; a miss comes back the next day. Open responses and follow-up messages go to Cloudflare Workers AI only when submitted. Check the reference before relying on feedback. The notebook and original explanations are private to the course owner; chat history lasts for the current exercise.

## Run locally

Install dependencies with `npm ci`. `npm run dev` opens the static course editor preview on http://localhost:8080 with browser-only progress. For login, database and tutor flows use the Worker:

```sh
npm run build
npx wrangler d1 migrations apply DB --local
(umask 077; printf 'COURSE_KEY=%s\n' "$(openssl rand -hex 16)" > .dev.vars)
npm start
```

Use localhost and the access code from `.dev.vars`. Local Worker progress uses local D1. Workers AI calls use the signed-in Cloudflare account and may incur charges. Use `npm test` for the automated checks. The Docker exercises run on your computer, not on the Worker.

## Deploy

This is a single-owner site: everyone with the access code shares the same progress. Keep the code in a password manager. Configure a private D1 binding in `wrangler.jsonc` for your own deployment, choose a unique Worker name, and use `npx wrangler secret put COURSE_KEY` to set a random access code of at least 32 characters. Changing the secret signs out existing devices. No key belongs in the repository or client bundle. Run `npm run deploy` to build, apply database migrations and publish. Only the exported assets and Worker are deployed. Sign in again after 30 days. Keep a pending device open until **Synced** before clearing its storage.
