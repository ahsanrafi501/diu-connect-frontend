# Defense verification — 12 December 2026

## Verified locally

- Frontend TypeScript checks, ESLint, formatting and production build passed.
- Backend TypeScript checks, build and formatting passed.
- Backend integration run: **39 tests passed**, using disposable PostgreSQL and Redis.
- Chromium rehearsal passed against the real frontend and backend:
  - registration through Nodemailer into the local SMTP inbox;
  - rejection of an incorrect verification code, correct-code verification and login;
  - new-member profile creation, affiliation submission and admin approval;
  - admin, student, faculty and alumni login and role-dependent navigation;
  - mobile layout, dashboard accessibility, feed filtering and people search;
  - profile editing and persistence after reload;
  - project and opportunity publishing;
  - connection request, acceptance and delivery of a direct message;
  - project application and acceptance visible to both participants;
  - opportunity bookmarking and report submission;
  - administrator review and dismissal of a content report;
  - production pages excluding local demo credentials and account-picker controls.
- Demo shutdown removed temporary login credentials.
- MCP integration tests passed for discovery, authorization, scopes, approved writes,
  conflict detection, replay prevention, token rotation and revocation.

## Changes in this verification pass

The local demo now captures verification emails in a loopback-only inbox instead
of discarding them. The browser rehearsal covers the above cross-account flows.
Authenticated members have separate request quotas even behind the frontend proxy.
A Mac launcher and defense walkthrough are included.

## Remaining external prerequisites

No hosted PostgreSQL, Redis or SMTP accounts were configured for this pass.
No new Vercel release was deployed, real DIU-inbox delivery was not tested,
and a live ChatGPT account was not linked. These require hosted services,
an authorized sender and the interactive ChatGPT connection. The existing
Vercel deployment must not be presented as the newly verified local build.

## Known observations

The development server emitted an image-loading performance hint and a PostgreSQL
driver deprecation warning. One response-stream warning occurred when a test
browser context closed after submitting an affiliation; the submission persisted
and the administrator approved it successfully. These did not fail the checks.
The initial cold Redis compilation exceeded the previous test startup deadline;
the runner now allows five minutes for first-time preparation.

The local launcher deliberately resets all sample data when stopped. Keep it
running throughout the presentation. Use separate browser profiles for distinct
roles rather than signing into different roles in tabs sharing the same cookies.
