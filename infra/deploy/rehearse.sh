#!/usr/bin/env bash
# Run only in a disposable copy of the database image, with --network none and /input:ro.
set -euo pipefail
umask 077
[[ -f /.dockerenv && -d /input && $(id -u) = 0 ]]
[[ "$(ls /sys/class/net)" = lo ]] || { echo 'Disable the container network first.' >&2; exit 1; }
unset PGHOST PGPORT PGUSER PGDATABASE PGPASSWORD PGSERVICE
work=$(mktemp -d)
chown postgres:postgres "$work"
export PGHOST="$work" PGUSER=findspace PGDATABASE=findspace
pg() { gosu postgres "$@"; }
query() { pg psql -X -Atq -v ON_ERROR_STOP=1 -c "$1"; }
start() {
  pg pg_ctl -D "$1" -l "$work/postgres.log" -w -t 180 start \
    -o "-c listen_addresses='' -k $work -c archive_mode=$2 -c archive_command='cp %p $work/wal/%f'"
}
begin=$(date +%s)
if [[ ${1:-} = --sample ]]; then
  # Simulate loss of the primary after a write beyond the base and before a later deletion.
  pg mkdir "$work/wal"
  pg initdb -U findspace -D "$work/source" >/dev/null
  start "$work/source" on
  pg createdb findspace
  pg pg_restore --exit-on-error -d findspace < /input/sample.dump
  [[ $(query 'SELECT count(*) FROM discoverable_units') = 105 ]]
  pg pg_basebackup -D "$work/base" -X stream --checkpoint=fast
  pg pg_verifybackup "$work/base"
  query "CREATE TABLE drill (v int); INSERT INTO drill VALUES (1)"
  stamp=$begin
  query "SELECT pg_create_restore_point('snapshot_$stamp')" >/dev/null
  query 'DELETE FROM drill'
  query 'SELECT pg_switch_wal()' >/dev/null
  pg pg_ctl -D "$work/source" -m fast -w stop
  pg mkdir "$work/files"
  echo rehearsal | pg tee "$work/files/check.txt" >/dev/null
  pg tar -czf "$work/media.tgz" -C "$work/files" .
  media="$work/media.tgz"
  archive="$work/wal"
else
  cd /input
  stamp=$(cat latest)
  [[ $stamp =~ ^[0-9]{10}$ ]]
  day=$(cat "$stamp.base-day")
  [[ $day =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]
  [[ $(sha256sum "$stamp.media.tgz") = "$(cat "$stamp.sha256")" ]]
  pg_verifybackup "$day.base"
  cp -a "$day.base" "$work/base"
  chown -R postgres:postgres "$work/base"
  cd "$work"
  archive=/input/wal
  media="/input/$stamp.media.tgz"
fi
# Read WAL from the immutable source. Promote only the throwaway copy at the exact named point.
pg mkdir "$work/media"
pg tar --no-same-owner -xzf - -C "$work/media" < "$media"
cat >> "$work/base/postgresql.auto.conf" <<EOF
restore_command = 'cp $archive/%f %p'
recovery_target_name = 'snapshot_$stamp'
recovery_target_action = 'promote'
EOF
pg touch "$work/base/recovery.signal"
start "$work/base" off
for i in $(seq 180); do
  [[ $(query 'SELECT pg_is_in_recovery()') = f ]] && break
  sleep 1
done
[[ $(query 'SELECT pg_is_in_recovery()') = f ]]
grep -q "recovery stopping at restore point .*snapshot_$stamp" "$work/postgres.log"
query 'SELECT count(*) FROM discoverable_units; SELECT postgis_version()' >/dev/null
if [[ ${1:-} = --sample ]]; then
  [[ $(query 'SELECT count(*) FROM drill') = 1 ]]
  grep -qx rehearsal "$work/media/check.txt"
fi
pg pg_ctl -D "$work/base" -m fast -w stop
age=$((begin-stamp))
elapsed=$(($(date +%s)-begin))
echo "Recovery point age at start: $age seconds. Database and media restoration: $elapsed seconds."
(( age >= 0 && age <= 900 && elapsed <= 14400 ))
