# Standalone console demo

Use Node 24 and run **npm ci** followed by **npm run build:demo**. Serve only **dist-demo/** on a dedicated static origin with HTTPS and compression. Use ?lang=zh or ?lang=en to override browser language. The normal production build does not load this entry.

The dashboard and translation strings come from the Web UI. Devices, users, roles and activity use an illustrative in-memory model. The role switcher is for exploring sample permissions. It provides no authentication. The session preview cannot control a device. Never enter real data. Reloading, switching language or choosing Reset clears changes.

The build rejects imports from other application modules. CSP blocks network connections and form submissions. Do not proxy API or WebSocket routes to this origin.

## Browser verification

1. Add a device, simulate a session and find both entries in Activity.
2. Switch to Taylor Lin. Only Support devices appear and simulation is disabled.
3. Return to Alex Chen, enable simulation for Viewer under Roles, then switch back to Taylor Lin and test an online device.
4. Reset. Verify the new device and activity are gone, and the Viewer role is back to read-only.
5. Check both languages and themes. The network panel should contain only the page and static assets.
