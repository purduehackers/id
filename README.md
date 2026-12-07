# 🦑 squid

The new Purdue Hackers ID, an OIDC provider that other apps can sign in.

## Setup

You can run and build with **Deno**:

```sh
cp .env.example .env

deno install
deno task db:push
deno task dev
```

## Usage

To create a client that uses ID as a way of logging in, first go to ID's dashboard and create an application. There, you will input your application's name, scopes and redirect url.

In turn, you will receive a client id to use it in whatever client you are using. Any OIDC client can use the issuer `https://id.purduehackers.com/api/auth`, this is an example with [`openid-client`](https://github.com/panva/openid-client) in a SvelteKit website:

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

## MCP server

ID has a remote MCP server at `https://id.purduehackers.com/mcp`.

```sh
claude mcp add --transport http purduehackers https://id.purduehackers.com/mcp
```

Access tokens must have the audience `https://id.purduehackers.com/mcp`.

Migration `0006_directory_github_scope.sql` extends the existing directory
resource's allowed scopes without changing client grants. New resource setup and
the application/admin scope selectors use the shared `DIRECTORY_SCOPES` catalog.
