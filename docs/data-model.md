# Backend data model decisions

## Assignment templates

Assignment prompts are stored in the `assignment_templates` collection. Each template references one course and one module (`resources` document), so the module is the stable lookup key. A module can have at most one template. Templates contain the student-facing `title`, `topic`, `week`, `brief`, and `deliverables`, plus publication state and timestamps.

Authenticated students and tutors can read published templates:

- `GET /api/v1/assignment-templates?courseId=<id>&moduleId=<id>` lists published templates (both filters are optional).
- `GET /api/v1/assignment-templates/courses/:courseId/modules/:moduleId` returns a module's published template.

Tutors manage templates with `POST /api/v1/assignment-templates`, `PUT /api/v1/assignment-templates/:templateId`, and `DELETE /api/v1/assignment-templates/:templateId`. Create accepts `courseId`, `moduleId`, `title`, `brief`, and `deliverables`; `topic`, `week`, and `isPublished` are optional.

## Student course subscriptions

Keep `students.courses` as an array of course slugs for the current subscribed/not-subscribed feature. A separate enrollment collection is not needed until the product requires enrollment dates, lifecycle/status, per-course progress, or enrollment history. When those fields are needed, migrate subscriptions to an `enrollments` collection with references to student and course.

## Content and submissions

Course documents can store learning outcomes, tags, publication state, and the tutor who created them. Learning resource/module documents store their resource type, publication state, author, and timestamps while retaining the existing course slug/name fields for older records.

Assignment submissions keep the existing display fields (`courseSlug`, `courseName`, and `moduleName`) and can also reference the course, module, and assignment template directly. They store submission status, uploaded attachment metadata, submission/review timestamps, reviewer, feedback history, and the existing AI draft and rubric data. When students submit using a course slug and module name, the backend resolves and stores the references automatically. Existing submissions can continue to rely on their legacy text fields until migrated.

AI session records may reference the relevant course, module, and assignment in addition to the prompt, response, scope, and metadata already stored.

## Tutor ownership

Tutor-created courses, modules, and assignment templates store the authenticated tutor's user ID in `createdBy`. The API assigns this field from the verified session rather than trusting request data. Tutor catalog reads, module/resource edits, assignment-template management, tutor review queues, AI feedback drafts, and AI resource context are scoped to that tutor's courses and modules. Students can browse published courses, modules, and templates across tutors. Platform-seeded sample courses remain ownerless and are not writable by tutors.
