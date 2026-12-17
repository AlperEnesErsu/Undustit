#!/usr/bin/env bash
# Runs every migration in order on an empty Postgres, runs 4 to 18 a second time (they must be safe to
# repeat), then the checks. Needs psql and the usual PG* variables (PGHOST, PGPORT, PGUSER, PGPASSWORD).
#   bash tests/sql/calistir.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
export PGCLIENTENCODING=UTF8 PGOPTIONS="--client-min-messages=warning"
run(){ echo "== $1"; psql -v ON_ERROR_STOP=1 -q -X -f "$1"; }
run tests/sql/0-supabase-taklit.sql
for f in supabase/sema.sql supabase/2-fikirler.sql supabase/3-hiz.sql supabase/4-acilis.sql supabase/5-guven.sql supabase/6-gorsel.sql supabase/7-firma.sql supabase/8-gizli.sql supabase/9-saglam.sql supabase/10-hata.sql supabase/11-etkinlik.sql supabase/12-vaka-modeli.sql supabase/13-moderasyon.sql supabase/14-numune.sql supabase/15-basvuru.sql supabase/16-kullanici-adi.sql supabase/17-oy.sql supabase/18-talep-kilidi.sql; do run "$f"; done
run supabase/4-acilis.sql
run supabase/5-guven.sql
run supabase/6-gorsel.sql
run supabase/7-firma.sql
run supabase/8-gizli.sql
run supabase/9-saglam.sql
run supabase/10-hata.sql
run supabase/11-etkinlik.sql
run supabase/12-vaka-modeli.sql
run supabase/13-moderasyon.sql
run supabase/14-numune.sql
run supabase/15-basvuru.sql
run supabase/16-kullanici-adi.sql
run supabase/17-oy.sql
run supabase/18-talep-kilidi.sql
run tests/sql/kontrol.sql
# 26 stands on its own (is_admin(), auth.uid()), so it is checked here although 19 to 25 are not run
run supabase/26-olcum.sql
run supabase/26-olcum.sql
run tests/sql/olcum.sql
run tests/sql/eposta.sql
# 28 changes what 20 to 27 made, so it runs on the real chain, in a database of its own
psql -v ON_ERROR_STOP=1 -q -X -c 'drop database if exists kvkk' -c 'create database kvkk'
export PGDATABASE=kvkk
run tests/sql/0-supabase-taklit.sql
for f in supabase/sema.sql supabase/{2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,23,24,25,26,27}-*.sql supabase/28-kvkk.sql supabase/28-kvkk.sql; do run "$f"; done
run tests/sql/kvkk.sql
