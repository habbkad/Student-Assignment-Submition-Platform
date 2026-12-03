# Assignment Submission Platform API

Express and MongoDB API for the student/tutor course and assignment platform. The React frontend lives in the sibling `assignment_submition_platform/` directory.

## Features

- JWT login/signup with role-aware student and tutor endpoints.
- Course catalog and module/resource APIs, including sample catalog seeding.
- Course subscriptions and student assignment/course history.
- Assignment submission, file upload, tutor review, and feedback workflows.
- Module-linked assignment templates with tutor ownership checks.
- AI routes for submission pre-checks, assignment coaching, resource Q&A, and tutor feedback drafts.
- Demo student/tutor accounts, sample profiles, courses, modules, and assignment records seeded after a successful database connection.

## Requirements

- Node.js 22 recommended.
- MongoDB connection string (local MongoDB or MongoDB Atlas).
- npm or Yarn.

## Configuration

Copy the example configuration and fill in the values for your environment:

```bash
cp src/config/.env.example src/config/.env
```

Required or commonly used values:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `5002`. |
| `MONGO_DB_URI` | MongoDB connection string. |
| `JWT_SECRETE` | Long random secret used to sign access tokens. |
| `JWT_EXPIRE` | Token lifetime, such as `30d`. |
| `JWT_COOKIE_EXPIRE` | Auth cookie lifetime in days. |
| `CLIENT_URL` | Allowed frontend origin; local default is `http://localhost:3000`. |
| `OPENAI_API_KEY` | Optional model provider key. When absent, the local AI fallback is used. |
| `AI_MODEL` | Optional model name; example configuration uses `gpt-4.1-mini`. |

Never commit `src/config/.env` or put provider secrets in frontend environment variables.

## Run the API

```bash
cd Student-Assignment-Submition-Platform
npm install
npm run dev
```

The API listens on [http://localhost:5002](http://localhost:5002) by default. Startup connects to MongoDB first and runs the idempotent demo/catalog seeding routine before opening the HTTP listener.

Production start:

```bash
npm start
```

## Sample Accounts

After the first successful startup with an empty or partially seeded database:

- Student: `student1@example.com` / `password123`
- Tutor: `tutor1@example.com` / `password123`

The demo seeder creates missing records without intentionally replacing existing account data. Treat these credentials as development-only and remove or change them before deployment.

## API Groups

All routes are prefixed with `/api/v1`:

| Group | Prefix | Purpose |
| --- | --- | --- |
| Authentication | `/auth` | Signup, login, and sign out. |
| Students | `/students` | Profiles, subscriptions, and student history. |
| Tutors | `/tutor` | Tutor profiles and review identity. |
| Courses | `/courses` | Course catalog, course creation, and module creation. |
| Resources | `/resources` | Learning resource/module operations. |
| Assignments | `/assignments` | Submission, upload, review, and history data. |
| Assignment templates | `/assignment-templates` | Module-linked briefs managed by course tutors. |
| AI | `/ai` | Pre-check, coaching, resource answers, and feedback drafts. |

Protected endpoints accept the JWT bearer token in the `Authorization` header. The API also supports its auth cookie for browser sessions.

## Data Relationships

The main learning hierarchy is `Course -> Module/Resource -> Assignment Template -> Student Submission`. Student records store course slugs for subscriptions; submissions retain student, course/module context, links, uploaded-file reference, review state, and feedback. More detail is available in [docs/data-model.md](docs/data-model.md).

## File Uploads

Uploaded assignment files and profile images are served from the backend's local `assignments/` and `profile/` directories in the current implementation. Use persistent/object storage before deploying to an environment with ephemeral local disks.

## Development Notes

- Keep the API base URL in the frontend `.env` (`REACT_APP_API_BASE_URL`) pointed at this server.
- The configured `CLIENT_URL` must match the browser origin for credentialed CORS requests.
- Sample seeding runs on server startup after MongoDB connects; no separate seed command is required for these demo records.
- The `seed` and `seed:destroy` package scripts invoke the legacy `seeder.js` utility; `seed:destroy` deletes seed data and should be used cautiously.
