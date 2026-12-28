import { AppError, ownApp, type OwnedApp } from '$lib/server/apps';
import { DirectoryError } from '$lib/server/directory';
import type { WebhookEvent } from '$lib/server/webhook-policy';
import { WEBHOOK_EVENTS } from '$lib/server/webhooks';
import { z } from 'zod';
import { fail, ok } from './result';

export const APP_ID = z
	.string()
	.describe('The client ID of the application. Get it from list_my_apps.');
export const EVENTS = Object.keys(WEBHOOK_EVENTS) as [WebhookEvent, ...WebhookEvent[]];

export const withApp = async (
	userId: string,
	appId: string,
	run: (app: OwnedApp) => Promise<ReturnType<typeof ok>>
) => {
	const app = await ownApp(userId, appId);
	if (!app) return fail('You do not own an application with that client ID.');
	try {
		return await run(app);
	} catch (error) {
		if (error instanceof AppError || error instanceof DirectoryError) {
			return fail(error.message);
		}
		throw error;
	}
};
