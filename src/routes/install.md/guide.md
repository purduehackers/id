# Add Sign in with Purdue Hackers ID

Work in the application that needs sign-in. Inspect its authentication code, routes, environment conventions and dev server port. Reuse its OIDC library and session handling where possible.

## Connect the agent

Use the remote MCP server at **{{origin}}/mcp**. If it is already connected, call `list_my_apps` and skip setup when that succeeds. Otherwise, use the instructions for the current agent.

### Codex

```sh
codex mcp add purduehackers-id --url {{origin}}/mcp
```

If the browser doesn't open automatically, run `codex mcp login purduehackers-id --scopes apps,offline_access`.

### Claude Code

```sh
claude mcp add --transport http purduehackers-id {{origin}}/mcp
```

Open `/mcp`, select `purduehackers-id` and authenticate.

### Cursor desktop

In [Applications]({{origin}}/applications), register Cursor as a public client with callback `http://localhost:8787/callback` and scopes `apps` and `offline_access`. Merge this entry into the user's MCP settings and replace the placeholder with Cursor's client ID.

```json
{
	"mcpServers": {
		"purduehackers-id": {
			"url": "{{origin}}/mcp",
			"auth": {
				"CLIENT_ID": "YOUR_CURSOR_MCP_CLIENT_ID",
				"scopes": ["apps", "offline_access"]
			}
		}
	}
}
```

Click **Connect**. This registration lets Cursor connect to the MCP server. The project gets its own client ID below.

### Authorize access

Let the member sign in to ID in the browser. The `apps` scope lets the agent manage the member's applications. `offline_access` lets it refresh that connection. Keep passwords, verification codes and tokens out of chat.

If tools are missing, reload the agent's MCP connection or start a new session. If `create_app` is missing after sign-in, reconnect with `apps`. The member can revoke this connection in [Authorized apps]({{origin}}/authorized).

## Register the application

1. Call `list_my_apps`. Compare the project's configured client ID and callback URLs with existing registrations. Use `get_app` with the matching `app_id` to confirm the settings. Reuse a match. After a timeout, check the list again before retrying.
2. Show the member the proposed name, exact callback URLs, client type and scopes. Get approval before creating or changing an application. Use HTTPS for deployed web callbacks and HTTP only for loopback development. Include the port and the exact path the auth library handles.
3. Start with `openid`. Add `profile` for a name or avatar and `email` if the application uses email. Ordinary sign-in needs none of the agent's application-management permissions.
4. For a browser-only or native app, use a public client. For a backend that can store a secret, use a confidential client. Explain that `create_app` returns its one-time secret in the MCP result. Offer [manual registration]({{origin}}/applications) if the member wants to put the secret directly into a secret manager.
5. Call `create_app` with the approved settings. For example, a public web client could use the following arguments.

```json
{
	"name": "My project",
	"redirect_uris": ["http://localhost:3000/auth/callback"],
	"confidential": false,
	"scopes": ["openid", "profile"]
}
```

For a CLI without a browser callback, use `device: true` and `redirect_uris: []`. If MCP is unavailable, give the member the exact settings to enter in [Applications]({{origin}}/applications).

## Implement and verify sign-in

- Configure the returned `clientId` with issuer `{{origin}}/api/auth`. Use [OIDC discovery]({{origin}}/api/auth/.well-known/openid-configuration) for endpoints and signing keys. Public clients use `none` for token endpoint authentication. Confidential clients use `client_secret_basic`. Keep `clientSecret` in server-side configuration and out of logs, commits and browser bundles.
- For browser sign-in, use authorization code with PKCE (S256). Use the OIDC library to validate state and the ID token, including issuer and audience. Identify accounts by issuer and subject (`iss`, `sub`). Establish a session using the project's usual mechanism.
- Run the project's checks. Start the app, follow sign-in through consent and the registered callback, verify the signed-in session, then sign out. Report what passed and any step that still needs the member.
