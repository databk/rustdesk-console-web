# Console demo

Use Node 24, run **npm ci** and **npm run build:demo**. Serve **dist-demo/** at the root of a dedicated static origin with HTTPS and compression. Do not share the production origin, cookies, service workers or API proxy. Set PUBLIC_DEMO_URL on the marketing site to this origin. The optional ?lang=zh or ?lang=en selects the Umi locale.

## How it works

The demo runs the Web UI's Umi application, routes, layouts, translations and pages. The demo config selects hash routing, a runtime plugin and a local substitute for the session worker. The build script adds the demo bootstrap and a restrictive content security policy to the generated document. Always use the complete build command.

The sample administrator starts in the personal address book. The header menu switches users or resets the sample data. Edits live in memory until reload. The regular UI still saves preferences such as language and theme. Use fictitious data only.

The request adapter implements selected operations for the real tables and dialogs. It has no network fallback. Settings, updates, authentication providers and external builds are for inspection only. Native launches are intercepted. The web session renders a synthetic frame using the normal session pane on browsers supporting VideoFrame. It never connects to a host, accepts remote input or transfers files. The sample roles and audit data illustrate workflows and do not enforce real security.

## Verification

- Run **npx jest demo/store.test.ts --runInBand** and **npm run build**. Only the demo output should contain the demo marker.
- Edit a device note, simulate a desktop connection and inspect the console audit log.
- Switch to Taylor Lin and check that only Support devices remain. Switch back to Alex Chen and reset to restore the original rows.
- From Web Client, connect to DEV-PC-01 and verify the simulated session label. The browser should request only static resources, with no API, WebSocket or remote worker traffic.
