## What Was Built

- A minimal Customer Portal consisting of:
  - **Frontend**: Next.js 14 (App Router) app with pages:
    - `/login`: customer login via email + phone.
    - `/bookings`: lists “bookings” for the logged-in customer, sourced from ServiceM8 jobs.
    - `/bookings/[id]`: shows booking details, associated attachments, and a simple message thread.
  - **Backend**: Express.js API providing:
    - `POST /api/auth/login`: email + phone login, issuing a session token.
    - `GET /api/bookings`: returns jobs from ServiceM8 filtered to the logged-in customer.
    - `GET /api/bookings/:jobUuid`: returns details of a specific booking (job).
    - `GET /api/bookings/:jobUuid/attachments`: returns related ServiceM8 attachments.
    - `GET /api/bookings/:jobUuid/messages`: returns locally persisted messages for that booking.
    - `POST /api/bookings/:jobUuid/messages`: persists a new message server-side.

- **Real ServiceM8 integration**:
  - Uses the ServiceM8 REST API with API key authentication (via `X-Api-Key` header) to call:
    - `GET /api_1.0/job.json` (job list).
    - `GET /api_1.0/job/{uuid}.json` (job detail).
    - `GET /api_1.0/attachment.json?$filter=related_object_uuid eq '{job_uuid}'` (attachments).

## Reasoning Behind the Approach

- **Separation of concerns**:
  - Next.js handles all customer-facing UI and retains no direct knowledge of ServiceM8 or its auth model.
  - Express.js acts as a façade over ServiceM8, encapsulating auth, filtering, and any future data transform logic.

- **Security and API key handling**:
  - ServiceM8 API key is kept strictly on the server side.
  - Frontend communicates only with the Express backend using a short-lived, in-memory session token.

- **Scope and complexity management**:
  - Authentication is implemented as a simple email+phone lookup against a local in-memory “customer” table to satisfy the login requirement with minimal overhead.
  - Persistence for messages is in memory to keep the POC small and focused on ServiceM8 integration; a real system would use a database.

- **ServiceM8 integration**:
  - Jobs are treated as bookings.
  - Attachments are obtained via the documented `/attachment.json` endpoint filtered by job UUID.
  - Filtering jobs per customer is done inside the backend based on assumed job contact fields to avoid heavy investment in custom filters during the time-constrained POC.

## Assumptions Made

- Each customer maps to one or more ServiceM8 jobs where `contact_email` or `contact_mobile/contact_phone` matches the login email/phone.
- Job fields such as `contact_email`, `contact_mobile`, `job_address`, `status`, `description`, `contact_first`, and `contact_last` are available and correctly populated in the account.
- Attachments records include properties such as `uuid`, `url`, `mime_type`, and `filename` as per common community examples.
- API authentication is performed via an API key (`X-Api-Key` header), which is acceptable for a private integration for this exercise.
- In-memory persistence for messages is acceptable for this POC; durable storage is not required for evaluation.

## Potential Improvements

- **Authentication & security**
  - Replace in-memory sessions with signed JWTs stored in HTTP-only cookies.
  - Integrate a proper customer identity store (database) instead of a hard-coded list.
  - Implement rate limiting, CSRF protection, and more granular error handling.

- **Data model & filtering**
  - Use ServiceM8’s `$filter` capabilities to query only jobs belonging to a given client (e.g., by client UUID), rather than fetching a broader job list and filtering in memory.
  - Implement paging and cursor handling (`cursor` and `x-next-cursor` headers) for job and attachment lists.

- **Persistence**
  - Persist messages and possibly job snapshots to a real database (e.g., PostgreSQL, MongoDB, or SQLite), enabling full history and reporting.
  - Store a mapping between local customers and ServiceM8 client/job UUIDs for more robust association than email/phone matching.

- **UX and UI**
  - Improve styling, add loading skeletons, and unify error states.
  - Provide a richer booking detail view (status timeline, scheduled times, assigned staff, etc.).
  - Implement real-time updates for messages via WebSockets or Server-Sent Events.

- **ServiceM8 expansion**
  - Surface job activities (JobActivity endpoint) to show explicit “booking” time slots and staff assignments.
  - Allow customers to upload attachments or reschedule bookings where appropriate, using relevant ServiceM8 APIs.

## How AI Assisted the Workflow

- AI was used to:
  - Quickly survey the most relevant ServiceM8 API documentation and discussion threads (e.g., authentication options, `job.json`, `attachment.json` usage).
  - Propose an initial project structure and choose a pragmatic authentication and data-mapping strategy under time constraints.
  - Generate boilerplate code for:
    - Express.js routing, CORS configuration, and API client functions.
    - Next.js pages for login, listing bookings, viewing details, displaying attachments, and posting messages.
  - Draft concise technical documentation (this file) and setup notes.

- All generated code and design decisions were reviewed and adjusted to align with the functional and technical requirements of the exercise.


Log in with the demo credentials:

Email: client@example.com
Phone: 0412345678