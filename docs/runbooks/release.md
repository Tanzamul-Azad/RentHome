# Release and recovery

The operator owns deployment, monitoring and restore. The review lead owns the weekly audit sample. Keep the site in preview until the launch checks below are recorded.

## Prepare and deploy

1. Use a clean live database and a separate media volume. Deploying over legacy data can hide homes without owner declarations or complete review evidence. Reconcile them privately and collect new submissions. Never copy sample accounts to live.
2. Configure a verified SMTP sender or Google client and test with a controlled account. Sign in, run `python manage.py make_admin <staff-email>` in the API container and enroll the staff authenticator. Exercise recovery with a second authorized administrator. Keep SMS sending disabled.
3. Set the same SITE_STAGE at image build and runtime. For live, mount an encrypted remote POSIX filesystem at RECOVERY_ROOT on a dedicated mountpoint. Isolate each database cluster. Give the PostgreSQL container user write access to its wal directory. Require encryption in transit and at rest, remote version retention and a separate recovery credential. Only after independently verifying the mount, create an empty .remote-ready file there. The file alone proves nothing about encryption.
4. Use infra/deploy/start.sh. It loads compose.recovery.yaml for live. A live backup must have a verified base, recent WAL, a readable dump and matching media. Use external lifecycle rules to retain a full chain including the base preceding the oldest recovery point. Monitor capacity and prune only after a verified replacement. Full media snapshots every five minutes are suitable only for a small pilot.
5. GitHub Deploy requires DEPLOY_HOST, DEPLOY_USER, DEPLOY_SSH_KEY and a verified known_hosts line in DEPLOY_KNOWN_HOSTS. Dispatch from green main. It records the previous SHA in .git/previous-release, checks out the exact revision and verifies public routes. Verify an authenticated sign-in, search, contact and withdrawal manually on staging. Record SHA, timings and any errors.

## Monitor and respond

From a separate host, check /en, /bn/search, /api/v1/health and a controlled search every minute. Alert the operator on two failures or any missed backup threshold. Use a protected agent to run `python manage.py release_health` in the API service every minute. A missing worker heartbeat for 60 seconds or work older than ten minutes fails readiness. Alert on unhealthy containers, WAL archive failures, free space below 20%, an inaccessible remote mount or a latest marker over 15 minutes old. Check actual delivery to a controlled inbox independently. The marker records snapshot start time. Check archive continuity separately.

On failure record time, current SHA and impact without request bodies, contact details or tokens. Stop the release. Check migrate, backup, db, redis, web, worker and beat status. If the old revision can read the migrated schema, check out the recorded SHA and run start.sh. Otherwise keep writes paused and use an isolated restore or a forward fix. Retain the failed volume. Do not downgrade migrations automatically.

## Monthly recovery exercise

1. Record the UTC start and intended recovery time. Use a separate machine without external delivery credentials. Restore to empty paths using the same PostgreSQL major and PostGIS version.
2. Copy the last verified base that finished before the target. Verify with pg_verifybackup. Mount its WAL archive read-only. Configure restore_command to copy the requested WAL file from that archive and set recovery_target_time and recovery_target_action to pause. Add recovery.signal, start PostgreSQL and confirm replay reached the target. Promote the isolated copy only after validation. A daily dump via pg_restore into a fresh database is a fallback and may miss the recovery objective.
3. Restore the closest complete corresponding media archive. Check a known upload and the database reference. Inspect pending jobs before starting any workers. Run migration checks, rebuild_search and verify a controlled sign-in, listing, price, map and unpublish. Reconcile queued events and prevent duplicate sends.
4. Record the latest recovered write, media timestamp, elapsed recovery time and observed gaps. Require at most 15 minutes of loss and four hours to recover. For actual cutover, freeze writes, confirm the isolated copy, switch the application and retain the old cluster read-only until reconciliation. Return traffic only after the customer checks pass. Document detection time, recovery, owner and follow-up for every incident.

## Weekly field sample

In Django admin enter one PilotSample for the completed week. Retain source records separately under restricted access. Randomly recheck homes independently of the original reviewer and record unavailable homes. Review whether sampled owner replies addressed the question. For a completed signup cohort, count returners during days 8–14 once per account. Reconcile upheld scams and field spending against the same week's active units. The dashboard hides samples older than a week. Use no synthetic evidence for launch decisions.