# Add Purdue Hackers ID to your app

Use this guide in the project you want people to sign in to. You need a Purdue
Hackers ID account and a coding agent that supports remote MCP over HTTP.

- MCP server: https://id.purduehackers.com/mcp
- OIDC issuer: https://id.purduehackers.com/api/auth
- OIDC discovery: https://id.purduehackers.com/api/auth/.well-known/openid-configuration
- Application dashboard: https://id.purduehackers.com/applications

## 1. Connect your agent

Add the MCP server using your agent's settings. Sign in with your Purdue
Hackers ID in the browser and consent to **See and manage the applications
you made** (the `apps` scope). The agent connection may also request
`offline_access` so it can refresh its connection.

### Claude Code

```sh
claude mcp add --transport http --scope user purduehackers-id https://id.purduehackers.com/mcp
```

In Claude Code, open `/mcp`, select `purduehackers-id`, and authenticate. Use a
recent version with OAuth Client ID Metadata Document (CIMD) support.
[Claude Code MCP documentation](https://code.claude.com/docs/en/mcp)

### Codex

```sh
codex mcp add purduehackers-id --url https://id.purduehackers.com/mcp
codex mcp login purduehackers-id --scopes apps,offline_access
```

Complete browser sign-in when prompted. If the tools do not appear in your
current session, start a new one. [Codex MCP documentation](https://learn.chatgpt.com/docs/extend/mcp)

### Cursor desktop

Create a **public** application named **Cursor MCP** from the ID dashboard.
Register `http://localhost:8787/callback` and select `apps` and
`offline_access`. Add this entry to your user MCP settings, replacing
`YOUR_CURSOR_MCP_CLIENT_ID` with the client ID from that application.

```json
{
  "mcpServers": {
    "purduehackers-id": {
      "url": "https://id.purduehackers.com/mcp",
      "auth": {
        "CLIENT_ID": "YOUR_CURSOR_MCP_CLIENT_ID",
        "scopes": ["apps", "offline_access"]
      }
    }
  }
}
```

Select **Connect** for the server and finish signing in in the browser.
The Cursor MCP application is the OAuth client for Cursor itself. In the next
step, create a separate application for your project.

## 2. Register your project

Ask the agent to inspect your project and identify its existing authentication
library, exact callback URLs and where server-side configuration belongs.
Have it call `list_my_apps` to check for an existing registration. Check a match
with `get_app` before reusing it.

Review the application name, callback URLs, client type and scopes before the
agent calls `create_app`. Register the exact development and production
callback URLs you use, including the port and path. Use HTTPS for deployed web
callbacks. HTTP is supported for loopback development callbacks such as
`http://localhost:3000/auth/callback`.

- **Confidential** is for apps with a backend that can store a secret. The client
  uses `client_secret_basic`.
- **Public** is for browser-only and native apps. The client uses `none` for
  token endpoint authentication.
- Start with `openid`. Add `profile` for profile fields or `email` if the
  project needs email. The `apps` permission belongs to the agent connection.
- Use device sign-in for a CLI or device that has no browser callback.

The tool returns a client ID. For confidential apps it also returns a
one-time client secret in the tool result. Treat your MCP client's tool history
as sensitive. If you want to keep the secret out of the agent's session, create
the confidential app in the ID dashboard and enter the secret directly into
your project's environment or secret manager. Keep secrets out of source
control, chat messages, logs and client bundles.

## 3. Implement and test sign-in

Use your project's OIDC library and the issuer or discovery URL above. For
browser sign-in, use authorization code with PKCE (S256), validate OAuth state
and the ID token, and use the issuer and subject as the user's stable identity.
Create your application's session the same way you do for its existing sign-ins.
Use the client ID of the application registered for the project.

Start the app and walk through sign-in in a browser. Verify that the callback
receives the authorization code, the app establishes a session, and the
signed-in user can reach a protected page. See the [repository's OIDC example](https://github.com/purduehackers/id#oidc-example)
for a SvelteKit implementation.

If the agent cannot connect, you can register the project directly on the
[Applications page](https://id.purduehackers.com/applications) and continue with
its client ID. If the connection works but `create_app` is missing, reconnect
and grant `apps`. You can remove an agent's access from
[Authorized apps](https://id.purduehackers.com/authorized).
