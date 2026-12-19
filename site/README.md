# Community Tokens Workbench

An independent, plain-language guide and workbench for the volunteer AI computers on [communitytokens.org](https://communitytokens.org/). It explains what each shared machine can do, which one fits a job, and how to use one or share your own, step by step. It is not an official Community Tokens page.

It is a static site: HTML, CSS and JavaScript plus two JSON data files. It makes no requests to any other server, needs no account or key, stores a visitor's saved plan only in their own browser, and costs nothing to host on Cloudflare Workers' free static-asset serving.

## What is in it

- **Start:** what the network is, an interactive drawing of how one request travels, the network's figures at the time of reading, the fastest way to start, and the privacy warning up front.
- **Machines:** all 12 founding machines with search, filters by what they do, sorting, a full profile for each (hardware, engine, models with size, format and context length, work done, trust, badges, addresses), side-by-side comparison of up to three, and a table of the 12 models.
- **Workbench:** pick one of 11 jobs (chat, long documents, code, tools, photos, images, speech, transcription, video, batches, private work). It shows the best route, the machines that fit in a stated order, and builds a ready-to-copy request in Windows PowerShell, macOS/Linux shell, Python, JavaScript, or as a prompt for a coding agent. Jobs can be saved to a plan and exported as Markdown or JSON.
- **Share:** the three ways to take part, a memory picker showing what machines like yours already serve, the enrolment steps with an invite-request email builder, a box-name and location checker, the setup commands for macOS/Linux and Windows, and the badge ladder with the Genesis Member deadline.
- **Learn:** 12 patterns found in the data, an interactive system map with its reinforcing and balancing loops, the six showcase builds, trust and privacy, rules and numbers, a glossary, every resource in one place, and a list of what could not be confirmed.

All facts were read from the public pages of communitytokens.org and its GitHub repository on 19 December 2026 between 03:39 and 03:50 UTC. Anything the guide infers is labelled "Our reading". Machine status was a snapshot; the live dashboard is linked throughout.

## Files

```
public/index.html        page shell and icon set
public/app.css           design tokens (light and dark) and components
public/app.js            all behaviour
public/data/network.json machines, models, figures, badges, showcase (built by tools/build_data.py)
public/data/guide.json   jobs, patterns, system map, rules, glossary, resources
public/_headers          security headers
public/404.html          not-found page
scripts/validate.mjs     checks the data before deploy
wrangler.jsonc           Cloudflare Workers config (static assets only)
```

The `tools` folder beside this one holds `build_data.py` (regenerates network.json), `domtest.cjs` (DOM and accessibility test with jsdom and axe-core) and `contrast.mjs` (WCAG contrast check for every colour pair in both themes). `source-notes` holds the notes taken from each page read.

## Run it yourself

You need Node.js 20 or newer.

```powershell
npm run check
npx wrangler dev
```

Then open http://localhost:8787.

## Deploy your own copy

```powershell
npx wrangler login
npm run deploy
```

Change `name` in `wrangler.jsonc` first if you deploy to your own account.

## Updating the facts

Community Tokens changes quickly. To refresh the guide, re-read the pages listed under Learn → About this guide, edit `tools/build_data.py` and `public/data/guide.json`, run `python3 tools/build_data.py`, then `npm run check`.

## Licences

The guide's own code and drawings are original and released under the MIT licence (see LICENSE in the repository root). Community Tokens' code is under AGPL-3.0 and its artwork, mascots, badges and branding are under CC BY-NC-ND 4.0, so none of that artwork is used here.
