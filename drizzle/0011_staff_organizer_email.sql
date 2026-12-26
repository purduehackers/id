-- Preserve existing permissions. Only the registered Staff client gets organizer email.
UPDATE oauth_resource SET allowed_scopes=json_insert(allowed_scopes,'$[#]','directory:organizer-email'),
 policy_version=coalesce(policy_version,1)+1, updated_at=cast(unixepoch('subsecond')*1000 as integer)
WHERE rtrim(identifier,'/')='https://id.purduehackers.com/api/directory'
 AND NOT EXISTS (SELECT 1 FROM json_each(allowed_scopes) WHERE value='directory:organizer-email');
--> statement-breakpoint
INSERT INTO audit_event (id,action,actor_username,target_id,target_username,app_name,"from","to")
SELECT lower(hex(randomblob(16))),'access','ID migration 0011',c.user_id,coalesce(u.username,'unknown'),c.name,a.granted_scopes,json_insert(a.granted_scopes,'$[#]','directory:organizer-email')
FROM directory_access a JOIN oauth_client c ON a.client_id=c.client_id LEFT JOIN user u ON u.id=c.user_id
WHERE c.client_id='imKyaDCJmHxDZkEIhrkhscEpzcCypaWK' AND c.client_secret IS NOT NULL
 AND EXISTS (SELECT 1 FROM json_each(a.granted_scopes) WHERE value='directory:roles')
 AND NOT EXISTS (SELECT 1 FROM json_each(a.granted_scopes) WHERE value='directory:organizer-email');
--> statement-breakpoint
UPDATE directory_access SET
 requested_scopes=CASE WHEN EXISTS (SELECT 1 FROM json_each(requested_scopes) WHERE value='directory:organizer-email') THEN requested_scopes ELSE json_insert(requested_scopes,'$[#]','directory:organizer-email') END,
 granted_scopes=json_insert(granted_scopes,'$[#]','directory:organizer-email'),
 decided_at=cast(unixepoch('subsecond')*1000 as integer)
WHERE client_id='imKyaDCJmHxDZkEIhrkhscEpzcCypaWK'
 AND EXISTS (SELECT 1 FROM oauth_client WHERE client_id=directory_access.client_id AND client_secret IS NOT NULL)
 AND EXISTS (SELECT 1 FROM json_each(granted_scopes) WHERE value='directory:roles')
 AND NOT EXISTS (SELECT 1 FROM json_each(granted_scopes) WHERE value='directory:organizer-email');
--> statement-breakpoint
-- Older adapter versions stored a JSON string around the client scope array.
UPDATE oauth_client SET client_credentials_scopes=CASE json_type(client_credentials_scopes)
 WHEN 'text' THEN json_quote('' || json_insert(json_extract(client_credentials_scopes,'$'),'$[#]','directory:organizer-email'))
 ELSE json_insert(client_credentials_scopes,'$[#]','directory:organizer-email') END
WHERE client_id='imKyaDCJmHxDZkEIhrkhscEpzcCypaWK' AND client_secret IS NOT NULL
 AND instr(client_credentials_scopes,'directory:organizer-email')=0
 AND EXISTS (SELECT 1 FROM directory_access a, json_each(a.granted_scopes) WHERE a.client_id=oauth_client.client_id AND value='directory:organizer-email');
