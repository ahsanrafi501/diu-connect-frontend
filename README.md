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
Any verified member can start a direct conversation from **Messages** or another
member’s profile; connection acceptance is optional. Conversations support sent/received
history, quoted replies and older/newer message pages. The same functionality is
available through MCP after approving private-message read/send permissions.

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

**Home** combines community posts, project updates and opportunities. Members can
publish text and photo posts, set an audience, react, comment, and edit or remove
their own content. Photos are stored in Cloudinary. Profile photos can also be
updated from **My profile**.

Forgotten passwords can be reset through the emailed-code flow on **Forgot password**.

## Mobile app

Open [/install](https://diu-connect-frontend.vercel.app/install) for the installable
PWA or the signed Android APK. The app uses the same account and backend.
See [PWA setup and verification](PWA.md). The Android wrapper source and build
scripts are in [DIU Connect Android](https://github.com/ahsanrafi501/diu-connect-android).

## Run the local demo

Install dependencies in both repositories, then run `npm run demo` from the
frontend. The launcher looks for a sibling `diu-connect-backend` checkout. Set
`DIU_DEMO_BACKEND_DIR` if you cloned the backend elsewhere.

Open the printed sign-in URL, choose **Admin**, **Student**, **Faculty** or
**Alumni**, then sign in. The demo creates sample records in a disposable
database, generates a fresh password, and binds its servers to loopback.
Press Ctrl+C to remove the demo database and credentials. Set
`DIU_DEMO_WEB_PORT` and `DIU_DEMO_API_PORT` if the default ports are in use.

The launcher also prints a local verification inbox URL. Use it to demonstrate
registration and email verification without sending external emails. The inbox
is bound to loopback, uses an unguessable URL, and is cleared when the demo stops.
See [the defense walkthrough](DEFENSE.md) for the rehearsal order and hosted
ChatGPT prerequisites.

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
