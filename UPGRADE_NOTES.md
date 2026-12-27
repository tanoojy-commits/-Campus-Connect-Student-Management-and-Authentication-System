# CampusConnect upgrade notes

## Deployment status

The local working tree contains assessment and activity-log routes and pages.
At inspection, remote `main` was at `a51c00a` and did not contain those files.
The live homepage returned HTTP 200 and referenced the older frontend bundle.
The Render dashboard's selected branch, deployed commit and build settings
could not be verified from the public homepage.

After reviewing and approving the changes, commit and push them to the branch
configured in Render. In Render, confirm the branch and deployed commit in
the service's Events page. Use the repository root, build with
`npm ci && npm run build` and start with `npm start`. Check the build log for
the Vite build and confirm the deployed commit matches the approved commit.
Keep the existing environment variables in Render. Render supplies `PORT`.
No deployment or Git push is performed by this work.

## Department review

New student forms use AIDE, AIML, AIDS, AIQE, AIAGA and CSE CORE, with years
1–4. Existing records are unchanged. Run `npm run plan:students` for a
read-only report of recognized and unrecognized department/year groups.

1. Export a backup before any approved migration.
2. Review unrecognized groups with the department owner. For example, an old
   CSE label may correspond to CSE CORE, but confirm this before changing it.
   Do not infer mappings for Civil, Mechanical, Electronics or Data Science.
3. Prepare an explicit list of approved record IDs and new values.
4. Review the proposed changes and test on a separate database first.
5. Apply only approved changes, then compare counts and inspect samples.
   Direct Atlas edits bypass application activity logs; keep a separate
   migration record of those edits.

## Collections

The existing `students`, `attendances`, `leaverequests` and `announcements`
collections remain in use. Mongoose adds `assessments` and `activitylogs`
when records are first written. Assessments reference a student and recorder,
and store subject, name, date, marks and publication status. Activity logs
store the actor, target, action, module, values, description and timestamps.
Log writes follow successful mutations. A failed log write produces a warning;
the mutation may already be saved. Direct database edits do not generate logs.

## API reference

Existing endpoints remain available under `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/health | Service health |
| POST | /api/auth/register | Student registration |
| POST | /api/auth/login | Login |
| GET, PUT | /api/students/profile | Own profile |
| GET | /api/students/stats | Dashboard totals |
| GET, POST | /api/students | List or add students |
| GET, PUT, DELETE | /api/students/:id | Student record |
| GET | /api/attendance/my-attendance | Own attendance |
| GET | /api/attendance/my-summary | Own attendance summary |
| GET | /api/attendance/student/:id | Student attendance |
| GET, POST | /api/attendance | List or mark attendance |
| PUT | /api/attendance/:id | Correct attendance |
| GET, POST | /api/announcements | List or create announcements |
| GET, PUT, DELETE | /api/announcements/:id | Announcement record |
| GET | /api/leaves/my | Own leave requests |
| GET, POST | /api/leaves | List or submit requests |
| PUT | /api/leaves/:id/cancel | Cancel a pending request |
| PUT | /api/leaves/:id/review | Review a request |
| GET, POST | /api/assessments | Filter or create assessments |
| GET | /api/assessments/my | Own published results |
| PUT, DELETE | /api/assessments/:id | Update, publish or delete |
| GET | /api/activity-logs | Search and filter activity history |

Assessment filters are `search`, `department`, `year`, `subject` and
`student`. Activity filters are `search`, `date`, `action`, `module`,
`student` and `page`.

## Postman

Import `postman/CampusConnect.postman_collection.json`. Set the collection's
`baseUrl` to the test service and use a separate test database for mutations.
Set the collection's existing session variables using your own test accounts.
For the assessment folder, set `assessmentStudentId` to an existing test
student in AIDE, Year 1. Create, edit and publish a result, inspect its history,
then remove only that test result if desired. Refresh the UI to check persistence.

## Student JSON

`database-import/students.profiles.json` contains 240 profiles. It currently
lacks the required password field and is **not ready for Atlas import**.
The local checker verifies IDs, emails and group counts. The optional
`node scripts/checkStudentImport.js --database` also counts collisions in
the configured database without writing. The database check failed with
MongoDB error 73 during this session, so existing collisions remain unknown.
Do not import until the file is complete and the database check succeeds.
For an approved, complete file, back up the target, use Atlas's import action
on the students collection in a test database first, and choose insert-only
behavior. Review counts and never overwrite existing records.

## Remaining work

Change Password is not implemented. The profile template lacks the required
password hashes. Live mutation, authentication and persistence tests have not
been run against a separate test database. These items must be completed before
calling the requested upgrade finished.
