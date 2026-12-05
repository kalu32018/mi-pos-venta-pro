# Database

Each folder holds one database: `production.sql` is the data of your published app and `development.sql` is the data you used while building in Anything.

Restore each database into its own **empty** PostgreSQL database with psql 14.19, 15.14, 16.10, 17.6 or 18.0 or newer (check with `psql --version`; older clients stop with `invalid command \restrict` and load nothing), and set the variables named above its command to that database's direct connection string, not a pooled one (see the Database section of MIGRATION.md):

```bash
# app-users-db-5e0b0ed5: the app reads it from DATABASE_URL
psql --no-psqlrc --set=ON_ERROR_STOP=1 --dbname="$DATABASE_URL" --file=database/app-users-db-5e0b0ed5/production.sql
```

Keep the `\restrict` and `\unrestrict` commands: they protect the restore against injected psql commands. Then follow the Database section of MIGRATION.md in your code export.
