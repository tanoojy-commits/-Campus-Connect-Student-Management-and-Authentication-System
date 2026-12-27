# CampusConnect

CampusConnect uses React, Vite, Tailwind, Express, Node.js and Mongoose.

## Database preparation

Set `MONGODB_URL` in the local `.env` to the new Atlas cluster and select
`authentication_system_db` in the URI. Keep the URI private. The initializer
refuses a different database name.

`npm ci` installs backend dependencies. Run `npm run init-db` to create the
six collections and their indexes. It can be run again without inserting records.
It verifies collection names after creation.

The collection schemas are in `database/collectionModels.js`. The HTTP controllers
still use the former combined student/account document. The server currently
refuses startup until those controllers and the account integration are converted
to the new schema. See [upgrade status](UPGRADE_NOTES.md).

## Local templates

`database-import/users.template.json` and
`database-import/students.template.json` contain 240 linked fictional records.
The user template has no password field and is not import-ready.
Run `node scripts/checkStudentImport.js` for local reference and group checks.
No records are imported by this command.

## Frontend

`npm run build` builds the Vite frontend. `npm run test:production` checks
rendering using synthetic responses. These checks do not verify live persistence.

## Collections

- users: account name, email, password and role
- students: user reference, registration number, department, year and phone
- attendances: student reference, date, status and marker
- leaves: student reference, date range, reason, status and reviewer
- announcements: title, message and creator
- activitylogs: actor, action, target, values, description and timestamps

The approved departments are AIDE, AIML, AIDS, AIQE, AIAGA and CSE CORE.
Academic years are 1 through 4. Direct database edits bypass application logs.

## Timetable

The timetable stores Monday–Saturday classes by department and year. Subjects
can be selected from the suggested names or entered as free text. Times use
24-hour HH:mm format. The database index prevents overlapping occupied minutes
within a group and day. Adjacent classes are allowed.

| Method | Endpoint |
| --- | --- |
| POST | /api/timetables |
| GET | /api/timetables?department=AIDE&year=1 |
| GET | /api/timetables/my |
| PUT | /api/timetables/:id |
| DELETE | /api/timetables/:id |

Run `npm run init-db` with the new database configured to create the
`timetables` collection and its index alongside the existing collections.
The HTTP server remains blocked by the unfinished collection conversion
described above. Live timetable operations require that conversion first.
