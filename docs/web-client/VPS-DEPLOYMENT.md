# Paired deployment

Use matching frontend and backend revisions. The companion
[backend PR](https://github.com/databk/rustdesk-console/pull/393) contains the
configuration and gateway deployment documentation. After merge, see
[`docs/web-client-integration.zh-CN.md`](https://github.com/databk/rustdesk-console/blob/main/docs/web-client-integration.zh-CN.md)
and [`deploy/web-client-gateway/README.zh-CN.md`](https://github.com/databk/rustdesk-console/blob/main/deploy/web-client-gateway/README.zh-CN.md).

## Configuration

Configure the Web Client in Console under **Settings → Web Client** (no environment variables are required):

- **Allowed Origins (Optional)**: Inherits **Settings → General → Site → Frontend URL** when left empty; supports multiple origins (`https://` or loopback `http://localhost` / `127.0.0.1`, including non-default ports).
- **ID / Relay Server (`hbbs` / `hbbr`)**: Co-located Docker or loopback services (`ws://hbbs:21118` / `ws://hbbr:21119`) are auto-detected; external deployments can specify `ws://` or `wss://` endpoints directly. These URLs are backend-only destinations and are never exposed to non-admin browsers.
- **Server Public Key (`id_ed25519.pub`)**: Auto-read when accessible from co-located `<DATA_DIR>/server/id_ed25519.pub`, or pasted once from the target `hbbs` host.

Retain existing JWT secrets, database/server volumes, server keys and certificates. Assign the Web Client role permissions before testing ordinary accounts.

The supplied Docker Nginx template and native frontend server binary both upgrade `/api/web-client/socket` to Console. Any outer HTTPS reverse proxy must preserve `Upgrade`, `Connection`, and the browser's `Origin` header (use **Test Connectivity** on the Web Client settings page to verify end-to-end).

Protect old `/ws/id`, `/ws/relay` and bare WS ports against anonymous browser
bypass. Keep native TCP/UDP access separate; Console authorization does not
automatically govern native clients. The backend example documents browser-Origin
filtering and its limitations.

## Publishing and rollback

Build with `SOURCE_COMMIT` set to the actual source revision. Publish the complete
static output and corresponding source; retain immutable image digests and a
rollback configuration. Do not use a movable `latest` tag as source evidence.
Keep `/web-client-worker.json`, `/system-update-health.json` and `/index.html`
uncached; missing JavaScript/WASM assets must return 404 rather than SPA HTML.

Grants/tickets are process-local. A single Console instance is supported;
replicas require the grant HTTP request and its sockets to reach the same instance.
Restarting Console ends existing browser sessions.

Read-only TCP diagnostics need no helper, extra container or system write. Actual
relay-socket reads can use an explicitly associated, already enrolled management
node. Optional in-process hbbs/hbbr management reuses Console and requires explicit
Docker access, enrolled container labels and private native management endpoints.
These permissions are unnecessary for reading Console's own TCP configuration.

For rollback, disable the feature, restore the matched frontend/backend revisions
and proxy configuration, and preserve all existing data and server keys.
