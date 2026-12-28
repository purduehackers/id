import type { RequestHandler } from './$types';
import { configuredOrigin } from '$lib/server/origin';
import guide from './guide.md?raw';

export const GET: RequestHandler = () => {
	const origin = configuredOrigin ?? 'https://id.purduehackers.com';
	return new Response(guide.replaceAll('{{origin}}', origin), {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
};
