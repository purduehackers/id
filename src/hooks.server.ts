import type { Handle } from '@sveltejs/kit';
import { building, dev } from '$app/environment';
import { auth } from '$lib/server/auth';
import { isForbiddenFormSubmission, isServerOAuthPath } from '$lib/server/csrf';
import { svelteKitHandler } from 'better-auth/svelte-kit';

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	if (!dev && isForbiddenFormSubmission(event.request)) {
		const message = `Cross-site ${event.request.method} form submissions are forbidden`;
		if (isServerOAuthPath(event.url.pathname)) {
			return Response.json(
				{ error: 'invalid_request', error_description: message },
				{ status: 403 }
			);
		}
		return event.request.headers.get('accept') === 'application/json'
			? Response.json({ message }, { status: 403 })
			: new Response(message, { status: 403 });
	}

	const session = await auth.api.getSession({ headers: event.request.headers });
	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	const response = await svelteKitHandler({ event, resolve, auth, building });
	return navigationRedirect(event.request, event.url, response);
};

async function navigationRedirect(request: Request, url: URL, response: Response) {
	if (
		request.method !== 'GET' ||
		url.pathname !== '/api/auth/oauth2/authorize' ||
		request.headers.get('sec-fetch-dest') !== 'document' ||
		!response.headers.get('content-type')?.includes('application/json')
	) {
		return response;
	}
	const body = await response
		.clone()
		.json()
		.catch(() => null);
	if (body?.redirect !== true || typeof body.url !== 'string') return response;

	const headers = new Headers(response.headers);
	headers.delete('content-type');
	headers.delete('content-length');
	headers.set('location', body.url);
	return new Response(null, { status: 302, headers });
}

export const handle: Handle = handleBetterAuth;
