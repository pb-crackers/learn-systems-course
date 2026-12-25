# Learn Systems

Open **Today** to resume, **Practice** to revisit due questions or explain an answer to the tutor, and **Labs** to pick up computer experiments you saved on your phone. Reading, quiz results, lab steps and notes sync independently. Review gaps after independent recall are 1, 3, 7, 14 and 30 days; a miss comes back the next day. Open responses and follow-up messages go to Cloudflare Workers AI only when submitted. Check the reference before relying on feedback. The notebook and original explanations are private to the course owner; chat history lasts for the current exercise.

Open **Notes** in a lesson to keep one running page alongside the text. On phones it opens from the bottom. Use **Notebook → New note** for an unrelated idea. Both editors autosave. At the start of a line, type `##` followed by a space for a heading or `-` followed by a space for a bullet. Check **Synced** before switching devices.

## Run locally

Install dependencies with `npm ci`. `npm run dev` opens the static course editor preview on http://localhost:8080 with browser-only progress. For database and tutor flows use the local Worker:

```sh
npm run build
npx wrangler d1 migrations apply DB --local
npm start
```

`npm start` uses a localhost-only entry point without Cloudflare sign-in. Never publish `worker/local.ts`. Local Worker progress uses local D1. Workers AI calls use the signed-in Cloudflare account and may incur charges. Use `npm test` for the automated checks. The Docker exercises run on your computer, not on the Worker.

## Deploy

This is a single-owner site. For a new deployment, choose a unique Worker name and private D1 binding in `wrangler.jsonc`. Protect **all traffic** with [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#protect-one-worker) and allow only your email. Set the matching team issuer and application audience in `worker/index.ts` and run `npx wrangler secret put OWNER_EMAIL` with the allowed address. The Worker verifies Access on every request. Changing the owner email transfers access to the same progress and notebook.

Run `npm run deploy` to build, apply database migrations and publish. Reload to sign in again when the Access session expires. Keep a pending device open until **Synced** before clearing its storage.
