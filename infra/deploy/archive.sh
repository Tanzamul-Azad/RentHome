#!/bin/sh
set -eu
umask 077
src=$1
dest=/archive/$2
if [ -f "$dest" ]; then
  cmp -s "$src" "$dest"
  exit $?
fi
cp "$src" "$dest.partial"
sync "$dest.partial"
mv "$dest.partial" "$dest"
sync /archive
