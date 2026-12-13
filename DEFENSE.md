# DIU Connect defense demonstration

## Start and reset

Install dependencies in both sibling repositories before the defense. Run
`npm run build` and `npm run test:demo` once while online so the browser and
local database binaries are available. The demo itself uses local PostgreSQL,
Redis and SMTP; it does not need hosted accounts.

From this frontend directory, run `npm run demo`. Keep that terminal open.
On this Mac, you can also double-click `Start Defense Demo.command`.
Open the printed sign-in URL and choose Student, Alumni, Faculty or Admin.
The generated credentials apply only to that running demo.

For multiple roles at once, use separate browser profiles or private windows.
Tabs in the same browser profile share a login session.

The terminal also prints a private **Local verification inbox** URL. Open it
to view codes sent by Nodemailer during the demo. Refresh after registering.
These messages are captured locally; they are not delivered to DIU inboxes.

Stop with Ctrl+C. All demonstration data, captured mail, sessions and temporary
credentials are deleted. Starting again restores the original four accounts
and example listings. Do not stop the launcher during the presentation.

If a port is busy, use
`DIU_DEMO_WEB_PORT=3100 DIU_DEMO_API_PORT=4100 npm run demo`.

## Suggested presentation sequence

1. **Registration:** register a new `@diu.edu.bd` demo address, open the local
   inbox, show incorrect-code rejection, verify the correct code and sign in.
   Explain that email verification and academic affiliation approval are separate.
2. **Profiles and discovery:** sign in as Student, edit the profile, then search
   People by name, skill or interest. Show profile visibility controls.
3. **Collaboration:** open the student's campus collaboration project as Alumni,
   apply for the business-planning role, then accept it as Student. Show the
   application's updated status from both accounts.
4. **Opportunities:** show the alumni internship example, save it as Student,
   and show the Faculty or Alumni publishing form. Students cannot publish
   opportunities without the required approved publisher affiliation.
5. **Connections and messaging:** request a connection as Student, accept as
   Alumni, then exchange a message. Messages require an accepted connection.
6. **Moderation:** report an example opportunity as Student, then review and
   dismiss the report as Admin. Explain the recorded moderation decision.
7. **MCP:** show Settings → Connected apps and explain scoped access, browser
   approval of profile changes and revocation. Demonstrate live ChatGPT only
   after the separate hosted connection has been verified.
8. **Security:** show logout, role restrictions and the invalid verification
   code result. Explain that passwords are hashed in PostgreSQL and codes and
   sessions are held in Redis.

## Verification commands

Frontend: `npm run typecheck`, `npm run lint`, `npm run build`,
`npm run test:demo`.

Backend: `npm run typecheck`, `npm run build`, `npm run test:integration`.
The integration suite uses real disposable PostgreSQL and Redis and tests
OAuth, scopes, approved MCP changes, conflicts, replay prevention and revocation.

## Hosted demonstration prerequisites

A deployment requires PostgreSQL, Redis and an authorized SMTP sender configured
in the backend; frontend and backend origins must match their real URLs.
Use a fresh demonstration database because the older standalone repository has
a different migration history. Never point demo seeding at real university data.

ChatGPT requires a reachable HTTPS MCP endpoint and an account that supports
connecting it. Local protocol test results do not establish a working ChatGPT
connection. Before presenting this as verified, connect the deployed endpoint,
read the linked profile, search permitted records, approve and commit a profile
change, revoke the connection and confirm access stops.

Real inbox delivery and hosted ChatGPT linking are pending until these services
and the interactive account connection are configured and tested.
