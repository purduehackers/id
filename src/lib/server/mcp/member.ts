import { termSemester, termYear } from '$lib/graduation';
import { PROVIDERS } from '$lib/providers';
import { rolesOf } from '$lib/roles';
import { pictureFor } from '$lib/server/avatar';
import { db } from '$lib/server/db';
import { account, user as userTable } from '$lib/server/db/schema';
import { emailsOf } from '$lib/server/emails';
import { eq } from 'drizzle-orm';

export async function profileOf(userId: string) {
	const [[row], emails, accounts] = await Promise.all([
		db.select().from(userTable).where(eq(userTable.id, userId)).limit(1),
		emailsOf(userId),
		db.select({ providerId: account.providerId }).from(account).where(eq(account.userId, userId))
	]);
	if (!row) throw new Error('User not found.');

	const linked = new Set(accounts.map((a) => a.providerId));
	return {
		id: row.id,
		username: row.username,
		name: row.name,
		given_name: row.givenName,
		family_name: row.familyName,
		picture: pictureFor(row),
		email: row.email,
		email_verified: row.emailVerified,
		other_emails: emails.map((e) => ({ email: e.email, verified: e.verifiedAt !== null })),
		phone_number: row.phone,
		graduation:
			row.graduationTerm === null
				? null
				: { semester: termSemester(row.graduationTerm), year: termYear(row.graduationTerm) },
		roles: rolesOf(row),
		connections: Object.fromEntries(PROVIDERS.map((p) => [p.id, linked.has(p.id)])),
		security_emails: row.securityEmails
	};
}
