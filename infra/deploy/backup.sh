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
  if [ "${SITE_STAGE:-preview}" = live ]; then
    # A specific archived WAL segment must contain the named recovery point.
    segment=$(psql -v ON_ERROR_STOP=1 -Atc "SELECT pg_walfile_name(pg_create_restore_point('snapshot_$started'))")
    test -n "$segment"
    psql -v ON_ERROR_STOP=1 -Atc 'SELECT pg_switch_wal()' >/dev/null
    for attempt in $(seq 30); do
      test -s "wal/$segment" && break
      sleep 2
    done
    test -s "wal/$segment"
    sha256sum "$snapshot.media.tgz" > "$snapshot.sha256"
    printf '%s\n' "$day" > "$snapshot.base-day"
  fi
  printf '%s\n' "$started" > latest.partial
  mv latest.partial latest
  cp latest /readiness/latest.partial
  chmod 644 /readiness/latest.partial
  mv /readiness/latest.partial /readiness/latest
  sleep 300
done
