#!/usr/bin/env bash
cd "$(dirname "$0")/.."
B=http://localhost:3000
fail=0
chk(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$2" "$B$3"); if [ "$code" = "$1" ]; then echo "ok   $4 -> $code"; else echo "FAIL $4 -> $code (want $1)"; fail=1; fi; }
post(){ code=$(curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST -d "$3" "$B$2"); if [ "$code" = "302" ]; then echo "ok   POST $2 -> $code"; else echo "FAIL POST $2 -> $code (want 302)"; fail=1; fi; }
A=/tmp/fm-a.txt; G=/tmp/fm-g.txt; C=/tmp/fm-c.txt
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
chk 200 $G "/m/agent" "agent /m/agent"
chk 200 $C "/m/client" "client /m/client"
chk 302 $G "/app" "agent /app"
chk 302 $C "/app" "client /app"
chk 302 $A "/m/agent" "admin /m/agent"
chk 302 $A "/m/client" "admin /m/client"
post $A "/app/admin" 'brand_name=Farm OS&address=test&support_phone=0100&farm_area=120'
post $G "/m/agent/log" 'kind=ري&note=ري الحقل ٤ ساعات'
post $C "/m/client/report" ''
chk 200 $A "/app?msg=x" "admin flash"
echo "---"; [ $fail -eq 0 ] && echo "ALL GREEN" || echo "FAILURES PRESENT"
