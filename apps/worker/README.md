# apps/worker: background jobs (NestJS standalone)

BullMQ processors and schedulers from the same codebase as the API: outbox publishing, notifications, media
(sharp resize, WebP/AVIF, EXIF strip), reconfirmation reminders and expiry, search sync, AI jobs.

Rule: every job is idempotent and carries the entity version it was created for.
