# DIU Connect Frontend

DIU Connect is a final-year software engineering project for Daffodil International University. The web interface helps students, alumni, and faculty discover people, collaborate on projects, and find opportunities.

The frontend uses Next.js, TypeScript, and shadcn/ui. The API lives in the separate [DIU Connect Backend](https://github.com/ahsanrafi501/diu-connect-backend) repository.

## Run locally

Use Node.js 24 and npm. From this repository, run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The public home page runs with no backend configuration.

## Connect the backend

Copy `.env.example` to `.env.local` and start the Express API. `BACKEND_URL` is
the server-only API origin. Set `FRONTEND_ORIGIN` to the exact address you open
in the browser and use the same value for `APP_ORIGIN` in the backend.

Server Components can read the backend directly. Browser requests go through
`/api/backend`, which limits the routes and methods it forwards. Authenticated
changes use the session cookie and the backend's CSRF token. API responses are
kept out of shared caches.

Open `/register` to request a verification code, then enter the code from your
DIU inbox in the same tab. With the backend's local Compose setup, use Mailpit
at `http://localhost:8025` to read the message. Open `/login` to sign in after
verification. The member area requires a valid session. Use Settings to sign
out of every DIU Connect website session on your account.

Open **My profile** to create or edit your profile, choose skills and interests,
and set its visibility. Run the backend seed to populate the skills and interests lists.
Open **Academic affiliations** from your profile to submit your DIU role and
see the review decision.

Use **People** to search member profiles by name, skill or interest. The
directory requires a complete profile and an approved affiliation, and shows
profiles according to their visibility settings.

Request a connection from another member’s profile. Open **Connections** to
accept or decline incoming requests, cancel sent requests, or remove a connection.
Accepted connections can exchange direct messages from the **Connections** page.

Open **Projects** to search by title, role or skill and see the available places
and expected weekly hours for each role.
Use **New project** to post roles and **My projects** to find, edit or close your listings.
Apply from an open role and use **Applications** to track or withdraw a
submission. Project owners can accept or decline incoming applications there.

Browse **Opportunities** by keyword or skill, follow available application
links, and bookmark listings in **Saved opportunities**.
Approved alumni and faculty can publish with **New opportunity**. Authors can
edit details or close recruitment from their listing.

Members can report profiles, projects, opportunities, and incoming messages.
Authorized moderators can review reports and affiliation requests in **Moderation**.

Open **Settings → Connected apps** to find the MCP endpoint and revoke app access.
Set `NEXT_PUBLIC_MCP_URL` before building the frontend to publish an HTTPS
endpoint, such as `https://api.example.edu/mcp`. MCP consent runs on the backend.

**Home** shows recent projects and opportunities in one feed, with filters
for each type and links to discover people in the DIU network.

## Run the local demo

Install dependencies in both repositories, then run `npm run demo` from the
frontend. The launcher looks for a sibling `diu-connect-backend` checkout. Set
`DIU_DEMO_BACKEND_DIR` if you cloned the backend elsewhere.

Open the printed sign-in URL, choose **Admin**, **Student**, **Faculty** or
**Alumni**, then sign in. The demo creates sample records in a disposable
database, generates a fresh password, and binds its servers to loopback.
Press Ctrl+C to remove the demo database and credentials. Set
`DIU_DEMO_WEB_PORT` and `DIU_DEMO_API_PORT` if the default ports are in use.

## Verify

```sh
npm run typecheck
npm run lint
npm run build
```

After building and installing dependencies in both repositories, run
`npx playwright install chromium` and `npm run test:demo`. The browser test
checks all four demo roles, permissions, feed filters, and the production
sign-in page. GitHub Actions runs these checks against a pinned backend commit.
