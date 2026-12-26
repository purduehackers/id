import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client';
import { organizerEmail } from '../src/lib/server/organizer-email.ts';
import { availableEvents } from '../src/lib/server/webhook-policy.ts';
import { MEMBER_CLIENT_SCOPES } from '../src/lib/server/scopes.ts';

const scope = 'directory:organizer-email';
const granted = new Set([scope]);
test('the organizer email permission returns a verified primary address only', () => {
	const account = {
		email: 'example@example.com',
		emailVerified: true,
		banned: false,
		role: 'admin,organizer',
		phone: 'test'
	};
	assert.deepEqual(organizerEmail(granted, account), {
		email: account.email,
		email_verified: true
	});
	assert.deepEqual(organizerEmail(new Set(['directory:roles']), account), {});
	for (const edit of [
		{ role: 'admin' },
		{ role: null },
		{ emailVerified: false },
		{ banned: true }
	])
		assert.deepEqual(organizerEmail(granted, { ...account, ...edit }), {});
	assert.equal(MEMBER_CLIENT_SCOPES.includes(scope), false);
	assert.ok(!availableEvents([scope]).includes('user.updated'));
});
test('grant migration preserves other clients and cannot grow on repeated runs', async () => {
	const sql = await readFile('drizzle/0011_staff_organizer_email.sql', 'utf8');
	const id = 'imKyaDCJmHxDZkEIhrkhscEpzcCypaWK';
	for (const wrap of [true, false]) {
		const db = createClient({ url: 'file::memory:' });
		await db.executeMultiple(`CREATE TABLE oauth_resource(identifier,allowed_scopes,policy_version,updated_at);
 CREATE TABLE oauth_client(client_id,client_secret,user_id,name,client_credentials_scopes);
 CREATE TABLE user(id,username);
 CREATE TABLE directory_access(client_id,requested_scopes,granted_scopes,decided_at);
 CREATE TABLE audit_event(id,action,actor_username,target_id,target_username,app_name,"from","to");
 INSERT INTO oauth_resource VALUES ('https://id.purduehackers.com/api/directory','["directory:roles"]',1,0);`);
		const roles = JSON.stringify(['directory:roles']);
		for (const app of [id, 'other']) {
			await db.execute({
				sql: 'insert into oauth_client values (?,?,?,?,?)',
				args: [app, 'test', 'owner', app, wrap ? JSON.stringify(roles) : roles]
			});
			await db.execute({
				sql: 'insert into directory_access values (?,?,?,0)',
				args: [app, roles, roles]
			});
		}
		await db.executeMultiple(sql);
		await db.executeMultiple(sql);
		const rows = (
			await db.execute(
				'select * from oauth_client join directory_access using(client_id) order by client_id'
			)
		).rows;
		assert.equal(rows[1].granted_scopes, roles);
		assert.equal(
			rows[0].client_credentials_scopes,
			wrap ? JSON.stringify(rows[0].granted_scopes) : rows[0].granted_scopes
		);
		assert.deepEqual(JSON.parse(String(rows[0].granted_scopes)), ['directory:roles', scope]);
		assert.equal((await db.execute('select * from audit_event')).rows.length, 1);
		db.close();
	}
});
