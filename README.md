# Community Tokens Workbench

An independent, plain-language guide and workbench for the volunteer AI computers on [communitytokens.org](https://communitytokens.org/). It explains what each of the 12 founding machines can do, which one fits a job, and how to use one or share your own computer. It is not an official Community Tokens page.

It is a static site: HTML, CSS and JavaScript plus two JSON data files. It makes no requests to any other server, needs no account or key, keeps a visitor's saved plan only in their own browser, and runs on Cloudflare Workers' free static-asset serving with no bindings and no Worker script.

All facts were read from the public pages of communitytokens.org and its GitHub repository on 19 December 2026 between 03:39 and 03:50 UTC. Anything the guide infers is labelled "Our reading". See [site/README.md](site/README.md) for what each part of the site holds.

## Folders

- `site/` is the deployable site: `public/` (the files served), `scripts/validate.mjs` (data checks), `wrangler.jsonc` (Cloudflare config) and `package.json`.
- `tools/` rebuilds and tests it: `build_data.py` regenerates `site/public/data/network.json`, `domtest.cjs` runs DOM and accessibility tests with jsdom and axe-core, and `contrast.mjs` checks every colour pair against WCAG 2.2 AA in both themes.
- `source-notes/` holds the notes taken from each source page, so anyone can check a figure against where it came from.

## Check it

You need Node.js 20 or newer. From the `site` folder:

```
npm run check
```

It prints a line starting with `OK` when the data is consistent.

To preview it locally on Cloudflare's runtime:

```
npx --yes wrangler@4 dev
```

Then open http://localhost:8787.

## Deploy it on the Workers free plan

From the `site` folder:

```
npx --yes wrangler@4 login
npx --yes wrangler@4 deploy
```

The Worker is named `community-tokens-workbench` in `wrangler.jsonc`. If you deploy your own copy, change `name` there first so it doesn't collide with a Worker you already have. The site serves static assets only, so it stays within the free plan.

## Run the tests

The accessibility test needs two packages that the site itself does not use. Install them in a scratch folder outside this repository, point `NODE_PATH` at that folder's `node_modules`, then from the repository root:

```
node tools/domtest.cjs site/public
node tools/contrast.mjs site/public/app.css
python3 tools/build_data.py
```

`build_data.py` rewrites `network.json` from the figures in the script, with checks that the totals add up.

## Licences

The guide's own code and drawings are original and released under the MIT licence; see [LICENSE](LICENSE). Community Tokens' code is under AGPL-3.0, and its artwork, mascots, badges and branding are under CC BY-NC-ND 4.0, so none of that artwork is used here.
