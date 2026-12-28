# Purdue Hackers ID

Add **Sign in with Purdue Hackers ID** to your project with your coding agent.
Read the [setup guide](https://id.purduehackers.com/install.md) or paste this
prompt into an agent in the project you want to connect.

```text
Add Sign in with Purdue Hackers ID to this project. Read
https://id.purduehackers.com/install.md and inspect the project's existing auth
code before making changes. Connect https://id.purduehackers.com/mcp using this
agent's MCP settings and pause for me to sign in with my ID in the browser.

Use list_my_apps to check for an existing registration. Show me the proposed
application name, exact callback URLs, public or confidential client type,
and scopes. Ask me to approve those settings before calling create_app.
For a confidential app, ask whether I want to create it in the ID dashboard
so the secret stays out of the agent session. Never print or commit secrets.

Use the project's existing OIDC library and auth conventions to implement
sign-in with the registered app. Run the project checks and tell me what you
verified and which browser sign-in step still needs me, if any.
```

You can also register a client in the [Applications dashboard](https://id.purduehackers.com/applications)
and connect any OIDC library to `https://id.purduehackers.com/api/auth`.

## Develop ID locally

Install **Deno** and **Node.js 22.17 or later**. Deno runs the project tasks,
and Node.js runs the XMCP compiler.

```sh
cp .env.example .env

deno install
deno task db:push
deno task dev
```

Set `ORIGIN` to your local server URL (such as `http://localhost:5173`) to
enable the MCP endpoint locally. The build runs the XMCP SvelteKit adapter
before Vite. The server uses an ID OAuth access token with the MCP URL as its
audience. OAuth scopes and ID roles determine which tools are available.

## OIDC example

This SvelteKit example uses [openid-client](https://github.com/panva/openid-client)
and a public client. Replace `my-app` with the registered client ID.

```ts
// src/lib/server/oidc.ts
import * as client from 'openid-client';

export const config = await client.discovery(
	new URL('https://id.purduehackers.com/api/auth'),
	'my-app',
	undefined,
	client.None()
);
```

```ts
// src/routes/login/+server.ts
import * as client from 'openid-client';
import { redirect } from '@sveltejs/kit';
import { config } from '$lib/server/oidc';

export async function GET({ cookies, url }) {
	const verifier = client.randomPKCECodeVerifier();
	const state = client.randomState();
	cookies.set('oidc', JSON.stringify({ verifier, state }), { path: '/', maxAge: 600 });

	redirect(
		302,
		client.buildAuthorizationUrl(config, {
			redirect_uri: `${url.origin}/callback`,
			scope: 'openid profile email',
			code_challenge: await client.calculatePKCECodeChallenge(verifier),
			code_challenge_method: 'S256',
			state
		})
	);
}
```

```ts
// src/routes/callback/+server.ts
import * as client from 'openid-client';
import { config } from '$lib/server/oidc';

export async function GET({ cookies, url }) {
	const { verifier, state } = JSON.parse(cookies.get('oidc') ?? '{}');
	cookies.delete('oidc', { path: '/' });

	const tokens = await client.authorizationCodeGrant(config, url, {
		pkceCodeVerifier: verifier,
		expectedState: state
	});
	const claims = tokens.claims(); // sub, name, email, ...
	// Create your session here.
}
```

If your application is confidential, use `client.ClientSecretBasic(secret)` instead of `client.None()`.

There's another example in `examples/demo-client` that doesn't rely on external dependencies, although it is significantly larger (200+ LOC) than this.
