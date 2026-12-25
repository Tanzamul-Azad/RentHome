#!/bin/sh
# A snapshot is advertised only once it can be read and the database copy is complete.
set -eu
umask 077
cd /backups
if [ "${SITE_STAGE:-preview}" = live ]; then
  test -d wal
  test -f .remote-ready
fi
while true; do
  started=$(date +%s)
  day=$(date -u +%F)
  snapshot=$day
  if [ "${SITE_STAGE:-preview}" = live ]; then
    snapshot=$started
    test "$(psql -Atc 'SHOW archive_mode')" = on
    if [ ! -d "$day.base" ]; then
      pg_basebackup -D "$started.partial" -X stream --checkpoint=fast
      pg_verifybackup "$started.partial"
      mv "$started.partial" "$day.base"
    fi
    psql -Atc 'SELECT pg_switch_wal()' >/dev/null
    verified=0
    for attempt in $(seq 30); do
      verified=$(psql -Atc "SELECT count(*) FROM pg_stat_archiver WHERE last_archived_time > now() - interval '12 minutes' AND (last_failed_time IS NULL OR last_failed_time < last_archived_time)")
      [ "$verified" = 1 ] && break
      sleep 2
    done
    test "$verified" = 1
  fi
  if [ ! -s "$day.dump" ]; then
    pg_dump --format=custom --file=.database.part
    pg_restore --list .database.part >/dev/null
    mv .database.part "$day.dump"
  fi
  if [ ! -s "$snapshot.media.tgz" ]; then
    tar -czf .media.part -C /media .
    tar -tzf .media.part >/dev/null
    mv .media.part "$snapshot.media.tgz"
  fi
  if [ "${SITE_STAGE:-preview}" != live ]; then
    find . -maxdepth 1 \( -name '*.dump' -o -name '*.media.tgz' \) -mtime +13 -delete
  fi
  printf '%s\n' "$started" > latest.partial
  mv latest.partial latest
  sleep 300
done
