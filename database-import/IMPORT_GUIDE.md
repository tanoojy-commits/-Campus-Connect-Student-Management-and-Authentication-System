# Manual import guide

The prepared file is `announcements.json`, containing five notices marked
DEMO. It uses an existing administrator reference from the configured
database. Review the attribution before importing. No database writes were
performed while preparing the file.

The JSON file is local to this workspace and excluded from Git because it
contains an actual administrator reference.

## Import the prepared notices

1. Connect MongoDB Compass to the same Atlas cluster used by CampusConnect.
2. Open the `campus_connect_db` database and the existing
   `announcements` collection.
3. Check that none of the five DEMO titles already exists.
4. Choose **Add Data**, then **Import JSON or CSV**.
5. Select `database-import/announcements.json` and choose JSON.
6. Review the import options and import into the existing collection.
   Do not drop or replace the collection.
7. Confirm five new documents appear and the notices are visible in the app.

The file contains MongoDB Extended JSON dates and ObjectIds. If the referenced
administrator has since been removed, stop and review the file before import.
Importing the same file twice will produce duplicate-key errors.

## Files not prepared

Student account, attendance and leave-request import files are unavailable.
The requested student file requires credential provisioning. Attendance and
leave examples should reference dedicated demonstration students, so no
fictional academic history was attributed to existing student accounts.

For a future complete import, the dependency order is students first,
then attendance and leave requests. Announcements require an existing
administrator. No existing collections need to be dropped or reset.
