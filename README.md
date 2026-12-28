# Purdue Hackers ID

To add **Sign in with Purdue Hackers ID**, open your project in Codex, Claude Code or Cursor and paste this prompt.

```text
Add Sign in with Purdue Hackers ID to this project. Follow
https://id.purduehackers.com/install.md and use the ID MCP server.
Let me sign in in the browser. Check for an existing app and confirm the
settings with me before creating one. Wire up sign-in and test the callback
and session. Keep secrets out of chat and source control.
```

The [setup guide](https://id.purduehackers.com/install.md) includes connection commands and an example registration. You can also [register an application manually](https://id.purduehackers.com/applications) and use the issuer `https://id.purduehackers.com/api/auth`.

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

## Develop ID locally

Install **Deno** and **Node.js 22.17 or later**. Deno runs the project tasks,
and Node.js runs the XMCP compiler.

```sh
cp .env.example .env
# Set ORIGIN and BETTER_AUTH_SECRET in .env before starting.
deno install
deno task db:push
deno task dev
```

Set `ORIGIN` to your local server URL (such as `http://localhost:5173`) to
enable the MCP endpoint locally. The build runs the XMCP SvelteKit adapter
before Vite. The server uses an ID OAuth access token with the MCP URL as its
audience. OAuth scopes and ID roles determine which tools are available.
