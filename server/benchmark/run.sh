#!/bin/sh
set -eu
[ "${RAILWAY_ENVIRONMENT_NAME:-}" = staging ] && [ "${RAILWAY_SERVICE_NAME:-}" = table-benchmark ] || exit 1
export PATH="$(pg_config --bindir):$PATH"
export NODE_ENV=test
data=$(mktemp -d)
initdb -D "$data" -A trust --no-locale -E UTF8 >/dev/null
pg_ctl -D "$data" -o "-k $data -h 127.0.0.1" -l "$data/log" -w start
trap 'pg_ctl -D "$data" -m fast -w stop' EXIT
export DATABASE_URL=postgresql://node@127.0.0.1:5432/tp_load_test
createdb -h 127.0.0.1 tp_load_test
node_modules/.bin/prisma migrate deploy
for n in 10 40 80 100 100 100; do
  echo "Starting $n tables"
  node --import tsx scripts/load.mjs "$n" 6 >"$data/results" 2>&1 || { tail -15 "$data/results"; exit 1; }
  grep '^LOAD_RESULT ' "$data/results"
done
echo "Benchmark complete"
