# Upgrade status

## Completed locally

- Removed the former results feature from routes, UI, models, tests and Postman.
- Added six collection schemas and an idempotent initializer.
- Added linked fictional profile templates and an offline reference checker.
- Added a database-name check to prevent connecting to the previous database.

## Outstanding

The existing HTTP controllers and account integration still use a combined
student/account document. They must be converted to the separate collections
before the server can start on the new database. Change Password and the
password-bearing import file remain incomplete. The templates are not import-ready.

The configured URI selected the previous database during this session.
Initialization was refused before opening a connection. No collections were
verified and no data was imported. Set the new URI locally, then run
`npm run init-db` to initialize the new cluster.

## Manual import

Do not import the templates as-is. Once complete account and student files are
available, check references and unique emails and registration numbers, and
back up the target database. Import users first and students second into the
matching collections using insert-only behavior. Verify counts and references.
Never overwrite existing records. No import runs automatically.

## Release

No push or deployment was performed. After completing the controller conversion
and testing against the new database, review the changes before approving a push.
