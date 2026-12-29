#!/usr/bin/env bash
# Route audit for every role, both languages, plus the CRUD write paths.
cd "$(dirname "$0")/.."
B=${B:-http://localhost:3100}
fail=0
chk(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$2" "$B$3"); if [ "$code" = "$1" ]; then echo "ok   $4 -> $code"; else echo "FAIL $4 -> $code (want $1)"; fail=1; fi; }
post(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST -d "$3" "$B$2"); if [ "$code" = "302" ]; then echo "ok   POST $2 -> $code"; else echo "FAIL POST $2 -> $code (want 302)"; fail=1; fi; }
A=/tmp/fm-a.txt; G=/tmp/fm-g.txt; C=/tmp/fm-c.txt
rm -f $A $G $C
curl -s -c $A -o /dev/null "$B/login/demo/admin"
curl -s -c $G -o /dev/null "$B/login/demo/agent"
curl -s -c $C -o /dev/null "$B/login/demo/client"
chk 200 /dev/null "/" "anon /"
chk 200 /dev/null "/login" "anon /login"
chk 200 /dev/null "/api/health" "anon /api/health"
chk 302 /dev/null "/app" "anon /app"
chk 302 /dev/null "/m/agent" "anon /m/agent"
chk 302 /dev/null "/m/client" "anon /m/client"
for p in /app /app/fields /app/crops /app/tasks /app/inputs /app/irrigation /app/pests /app/livestock /app/harvest /app/finance /app/reports /app/admin; do chk 200 $A "$p" "admin $p"; done
chk 200 $A "/?lang=en" "admin(en) /"
chk 200 $A "/app/fields?lang=en" "admin(en) /app/fields"
chk 200 $A "/app/tasks?lang=en" "admin(en) /app/tasks"
chk 200 $A "/app/admin?lang=en" "admin(en) /app/admin"
chk 302 $A "/login?lang=en" "admin(en) /login redirects home"
chk 200 $G "/m/agent" "agent /m/agent"
chk 200 $G "/m/agent/account" "agent /m/agent/account"
chk 200 $C "/m/client" "client /m/client"
chk 200 $C "/m/client/account" "client /m/client/account"
chk 302 $G "/app" "agent /app blocked"
chk 302 $C "/app" "client /app blocked"
chk 302 $A "/m/agent" "admin /m/agent blocked"
chk 302 $A "/m/client" "admin /m/client blocked"
# language switch sets a cookie and redirects
chk 302 /dev/null "/lang/en?next=/app" "anon /lang/en"
# CRUD
post $A "/app/fields" 'name=حقل السمسم&crop=سمسم&area=7&soil=طينية&irrigation=تنقيط&planted_day=2026-12-01&harvest_day=2027-03-01&status=قائم'
post $A "/app/crops" 'name=سمسم&plot_id=1&planted_day=2026-12-01&expected_day=2027-03-01&area=7&expected_tons=9&progress=10'
post $A "/app/tasks" 'title=ري حقل السمسم&place=plot:1&staff_id=2&kind=ري&due_day=2026-12-30&priority=عادي&status=مفتوح'
post $A "/app/admin/users" 'name=سالم فتحي&email=salem@farmos.app&password=salem1234&role=admin&job_title=مدير الحقول'
post $A "/app/admin" 'brand_name=Farm OS&address=أسيوط&support_phone=0100&farm_area=120'
post $G "/m/agent/log" 'kind=ري&note=ري الحقل ٤ ساعات'
post $C "/m/client/report" ''
# guards
post $A "/app/admin/users/1/delete" ''
echo "---"
[ $fail -eq 0 ] && echo "ALL GREEN" || echo "FAILURES PRESENT"
