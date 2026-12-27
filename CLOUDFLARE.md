# Publish Dockline on Cloudflare

Dockline is a standalone browser game. The same build serves the playable game at **/**, a browser and release check at **/check/** and a machine-readable version record at **/version.json**. The build publishes only those files and the static response headers. Company data stays in the player's browser.

## Find a previous deployment first

Sign in to [Cloudflare](https://dash.cloudflare.com/), choose the account that manages your domain and search **Workers & Pages** for `dockline`. Open any match and check its connected repository, latest successful production build and **Settings → Domains & Routes** or **Custom domains**. Look for an existing DNS record for `dockline` in the domain's DNS settings as well. If a project already serves Dockline, reuse it and its address so players can continue using their existing saves. Export a save before changing hosts.

## Recommended setup with Workers Static Assets

1. Open **Workers & Pages**, create a Worker and choose the option to import a Git repository. Select the GitHub account and grant access to `lknzmzd/LKNZMZD-DOCKLINE`. For an existing Worker, connect the repository under Builds.
2. Enter the settings below. The Worker name must match [wrangler.jsonc](wrangler.jsonc). The root folder contains [cloudflare-build.mjs](cloudflare-build.mjs) and the prebuilt game.
3. Deploy and wait for a successful production build. Use the actual `workers.dev` link shown on your Worker. Open the same URL with `/check/` added at the end.
4. To use the suggested address `dockline.lknzmzd.xyz`, add it as a **Custom Domain** under **Settings → Domains & Routes** once the zone is active in this account. Confirm that the hostname is available before attaching it. Wait for TLS and DNS activation and repeat the check on that hostname. No custom domain is required for testing.

| Setting | Value |
| --- | --- |
| Repository | `lknzmzd/LKNZMZD-DOCKLINE` |
| Worker name | `lknzmzd-dockline` |
| Production branch | `main` |
| Root directory | Repository root (default) |
| Framework preset | None |
| Build command | `node cloudflare-build.mjs` |
| Deploy command | `npx --yes wrangler@4.177.0 deploy` |
| Static assets directory | `./dist` from the Worker configuration |
| Build variable | `NODE_VERSION` = `24` |
| Runtime secrets, KV, D1, R2 | None |
| Preview branches | Optional. Keep the Cloudflare preview command at its default. |

Cloudflare's Git connection is separate from the GitHub release workflow. Once connected, production pushes to `main` trigger a new build. The game itself has no login, cloud save or multiplayer server. Keep account tokens outside the repository.

## Check the website

At `/check/` look for **Ready to play** and all five results. Run the check over HTTPS or on localhost. A fresh copy of the game starts in a sandbox without access to the saved company. The storage test creates, reads and removes a temporary key on the parent origin. The check is on demand and covers the current browser and response. It does not monitor uptime.

| Check | What to do if it fails |
| --- | --- |
| Release information | Open `/version.json` and check the production build and output folder. |
| Game file integrity | Check that `/` and `/version.json` came from the same commit. Purge old cache entries and disable any feature that rewrites the HTML. |
| Warehouse simulation | Check JavaScript errors, browser extensions and policies that block inline game code or sandboxed frames. |
| Map and vehicle fleet | Check canvas support and rebuild if the game file is incomplete. |
| Browser saves | Allow local site storage, check quota and use **Settings → Export save** for backups. |

For a gameplay check, open **Play Dockline**, buy the Swift 75, select **Use on RTM route** and open **Warehouses**. Build Rotterdam and advance to opening. Book a supplier truck at Hamburg and accept your first order once stock arrives. Follow **World map → Fleet** and enter Rotterdam to see the physical receipt. Reload after a save to confirm the vehicle and warehouse remain.

## Preview locally or deploy from a terminal

Use Node.js 24 and Python 3 from the repository root. The build checks that `index.html` exactly matches the source blocks. If you have edited game code, first run `python scripts/build.py` and commit the rebuilt file with your source changes.

```sh
node cloudflare-build.mjs
python -m http.server 8787 --bind 127.0.0.1 --directory dist
```

Open [the game](http://127.0.0.1:8787/) and [the check page](http://127.0.0.1:8787/check/). Stop the server with Ctrl+C. To check Worker packaging locally without publishing, run the following command.

```sh
npx --yes wrangler@4.177.0 deploy --dry-run --outdir .wrangler/dry-run
```

For a manual production deployment, run `npx --yes wrangler@4.177.0 login` with the intended account, followed by the build and deploy commands above. Choose either Git integration or manual publishing to avoid overlapping releases.

## Existing Pages project

If you use Cloudflare Pages, keep the same production branch, root, Node version and build command. Select **None** as the framework and **dist** as the output directory. Pages publishes the generated files automatically. Leave the Worker deploy command out of the Pages build. Use the Pages project's actual preview or production URL and append `/check/`. A previously built `dist` folder also works for a manual static upload.

## Updates and rollback

Confirm that `/version.json` matches the release in [VERSION](VERSION). For rollback, select the last successful deployment in Cloudflare and restore the corresponding source on the production branch before the next deployment. Export game saves first. An older game may be unable to read newer fleet data.

[Workers static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Pages build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/)
