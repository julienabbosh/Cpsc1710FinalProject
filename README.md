# Yale’s Next Bite

A student-built dining companion by **Julien Abbosh and Max Bishop**, for Yale CPSC 1710. It turns menu entries and personal preferences into a proposed place, plate, portions and explanation.

**[Live prototype](https://yale-plate-julien-max.soaringbluebird3.chatgpt.site)** — the landing page is public; application features require a ChatGPT-authenticated account with an exact `@yale.edu` email. This is not Yale CAS.

## What is here

The application source, dependency lockfile, database migrations, preference/plate planner, chat integration, source validation, interface and regression scripts are in [`app/`](app). They were exported from deployed source revision `4b94c01094330e0ea78d8004225c5052e9682774` on 8 December 2026. This repository has its own commit history.

The public copy includes an explicitly fictional menu and uses built-in photo placeholders and fallback fonts. It **does not contain the November 18 Yale/Nutrislice snapshot, third-party photographs or Yale font**. The class review archive supplied with the white paper retains the authorized snapshot and its original attribution notes. Permission for the Yale-only demonstration does not establish unrestricted public redistribution of those materials.

The preference, chat and validation algorithms are unchanged. Public-copy differences are the fictional fixture, empty photo manifests, removal of the font download, a fictional-data sign-in label, omission of the hosted project identifier, this documentation and a fixture smoke test. No credentials, student profiles, meal history, private chats, production database or Git history are included.

## How the application works

1. Separate lunch and dinner preferences supply calorie targets, protein minima, dietary choices and softer cuisine/location preferences.
2. A rule-based preference model builds plates, searches bounded portions and ranks target matches first. It is not a separately trained neural model.
3. The server gives relevant menu data and plate candidates to GPT-6 Luna through OpenRouter. Direct menu lookups can bypass the language model.
4. Source checks validate returned identifiers and nutrition claims; plate totals come from application calculations. These checks do not prove every qualitative sentence correct.
5. Saved plates, preferences, feedback and explicitly confirmed meals are stored in an account-scoped D1 database.

| Responsibility | Source |
| --- | --- |
| Preference and portion model | [`planner.ts`](app/lib/planner.ts), [`domain.ts`](app/lib/domain.ts), [`portions.ts`](app/lib/portions.ts) |
| Menu routing and request interpretation | [`chat-routing.ts`](app/lib/chat-routing.ts), [`meal-request.ts`](app/lib/meal-request.ts) |
| Model context and response checks | [`chat-context.ts`](app/lib/chat-context.ts), [`validation.ts`](app/lib/validation.ts), [`API route`](app/app/api/%5Baction%5D/route.ts) |
| Interface and personal library | [`experience.tsx`](app/app/experience.tsx), [`preferences.tsx`](app/app/preferences.tsx) |
| Access and storage | [`access.ts`](app/lib/access.ts), [`schema.ts`](app/db/schema.ts), [`migrations`](app/drizzle) |

## Run locally

Install Node.js **22.13.0 or newer** and npm. From a downloaded or cloned copy:

```sh
cd app
npm run install:ci
npm run build
```

Initialize a **new local database** by applying these migrations once, in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_furry_unus.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_normal_iceman.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_noisy_yellow_claw.sql
npm run dev
```

Open `http://localhost:5173` and use Sign in. Development simulates `local_seedy@yale.edu` on loopback; this mock identity is absent from the production build. Keep local development on loopback. Do not reapply raw SQL migrations to an already-migrated database or delete an existing database to resolve an error.

### Optional chat configuration

Set `OPENROUTER_API_KEY` in the ignored `app/.env.local`, using your own authorized key, then restart development. Do not commit or share it. The existing code uses `https://openrouter.ai/api/v1/chat/completions` and model ID `openai/gpt-6-luna`; account/model availability and charges depend on the provider. Browsing and deterministic plate planning do not need a model key. Live chat tests make paid provider requests.

The hosted version relies on Sites-managed identity and Cloudflare bindings. Deploying elsewhere requires equivalent trusted authentication that cannot be forged through client-supplied headers, plus database and secret configuration. Publishing this repository does not deploy a second site or grant access to the live database.

## Verification and reproducing the report

With dependencies installed, these checks work with the fictional fixture:

```sh
node node_modules/typescript/bin/tsc --noEmit
node scripts/test-public-fixture.mjs
```

The public fixture smoke test checks lunch/dinner target fit, vegan exclusions, reconstructed plate arithmetic and rejection of an unlisted food. It is not the report benchmark.

The retained `test-planner`, `test-preferences`, `test-chat-routing`, `test-meal-request` and `audit-preferences` scripts contain snapshot-specific expectations. **The fictional menu cannot reproduce the white paper’s 24/30 result or Commons/Saybrook coverage.** For those results, teaching staff should use the accompanying `yales-next-bite-source-and-evidence.zip` and its `START-HERE.txt`. Its `app/lib/menu.json` is the authorized fixed November 18, 2026 fixture; do not publish it here without additional permission. No automated menu refresh is enabled.

The original normalization script is retained for inspection but needs original raw menu/research inputs outside this export. Do not run it to fetch new menus under the existing one-time permission.

The deployed checkout passed build/type/regression checks during development. This public copy was checked for TypeScript compatibility and the fixture smoke test using the existing dependency installation; a clean install and full deployment on an independent machine have not been verified. No claim of a controlled user study, allergy safety, medical suitability or generally accurate AI answers is made.

## Attribution and rights

This is an independent student project, not an official Yale University application and not endorsed by Yale Hospitality. Refer to official Hospitality platforms for current menus, ingredients, nutrition and allergens. Do not rely on this app for food allergies, dietary restrictions or medical nutritional needs.

Third-party dependency and vendored license notices remain in their respective files. No new blanket license is asserted over the project or Yale materials. The fictional fixture is authored for software testing; its numbers are invented.

Drafted by Codex (OpenAI), based on the direction of Julien Abbosh.
