#!/usr/bin/env bash
set -euo pipefail

key=/data/configdb/replica.key
if [ ! -s "$key" ]; then
  umask 077
  head -c 48 /dev/urandom | base64 > "$key.tmp"
  mv "$key.tmp" "$key"
fi
chown mongodb:mongodb "$key"
chmod 400 "$key"

exec docker-entrypoint.sh mongod --replSet rs0 --keyFile "$key" --bind_ip_all
