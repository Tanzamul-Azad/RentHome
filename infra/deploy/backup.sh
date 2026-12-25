#!/bin/sh
# Once a night: a dump of the database and a copy of the uploaded photos, the last 14 of each kept.
# A dump is written beside the others first and renamed when whole, so none is ever half a file.
set -eu
cd /backups
while true; do
  today=$(date +%F)
  if pg_dump --format=custom --file=.database.part; then
    mv .database.part "$today.dump"
  else
    echo "backup: the database dump of $today failed" >&2
  fi
  if tar -czf .media.part -C /media .; then
    mv .media.part "$today.media.tgz"
  else
    echo "backup: the photo copy of $today failed" >&2
  fi
  find . -maxdepth 1 \( -name '*.dump' -o -name '*.media.tgz' \) -mtime +13 -delete
  sleep 86400
done
