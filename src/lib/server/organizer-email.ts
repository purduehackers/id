/** This scope never expands to secondary addresses, phone numbers or webhook fields. */
export function organizerEmail(
	scopes: ReadonlySet<string>,
	person: { email: string; emailVerified: boolean; banned: boolean | null; role: string | null }
) {
	if (
		!scopes.has('directory:organizer-email') ||
		!person.emailVerified ||
		person.banned ||
		!person.role?.split(',').includes('organizer')
	)
		return {};
	return { email: person.email, email_verified: true };
}
