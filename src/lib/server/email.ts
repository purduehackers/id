import { env } from '$env/dynamic/private';

type Mail = {
	to: string;
	subject: string;
	text: string;
};

export const emailConfigured = () => Boolean(env.RESEND_API_KEY);

export async function sendEmail(mail: Mail): Promise<void> {
	if (!emailConfigured()) return;

	const response = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			authorization: `Bearer ${env.RESEND_API_KEY}`,
			'content-type': 'application/json'
		},
		body: JSON.stringify({
			...mail,
			from: 'Purdue Hackers ID <id@mail.purduehackers.com>',
			reply_to: 'team@purduehackers.com'
		})
	});

	const body = await response.json().catch(() => null);
	if (!response.ok || !body?.id) {
		throw new Error(`Resend error: HTTP ${response.status} ${body?.name ?? ''}`);
	}
}
