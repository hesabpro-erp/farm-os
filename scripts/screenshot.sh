#!/usr/bin/env bash
# Screenshots every screen in both languages, at desktop, tablet and phone widths.
set -e
cd "$(dirname "$0")/.."
mkdir -p docs/screenshots
B=${B:-http://localhost:3100}
P=/tmp/farm-shots-profile
rm -rf "$P"
shot(){ google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --force-device-scale-factor=1 \
  --virtual-time-budget=5000 --user-data-dir="$P" --window-size=$2 --screenshot="docs/screenshots/$1.png" "$3" 2>/dev/null; }

# --- anonymous: landing and login, both languages ---
shot 01-landing-ar 1280,900 "$B/"
shot 02-login-ar 1280,900 "$B/login"
shot 03-landing-en 1280,900 "$B/lang/en?next=/"
shot 04-login-en 1280,900 "$B/login"
shot 05-phone-landing-ar 390,844 "$B/lang/ar?next=/"
shot 06-phone-login-ar 390,844 "$B/login"

# --- signed in as the farm manager, Arabic ---
shot _warm 1280,900 "$B/lang/ar?next=/login/demo/admin"
shot 07-dashboard-ar 1280,950 "$B/app"
shot 08-fields-ar 1280,1100 "$B/app/fields"
shot 09-field-form-ar 1280,1100 "$B/app/fields?new=1"
shot 10-delete-confirm-ar 1280,1000 "$B/app/fields?q=%D8%A7%D9%84%D8%B3%D9%85%D8%B3%D9%85#confirm"
shot 11-tasks-ar 1280,1000 "$B/app/tasks"
shot 12-reports-ar 1280,1000 "$B/app/reports"
shot 13-admin-ar 1280,1100 "$B/app/admin"
shot 14-livestock-ar 1280,900 "$B/app/livestock"
shot 15-phone-dashboard-ar 390,844 "$B/app"
shot 16-phone-drawer-ar 390,844 "$B/app#drawer"
shot 17-phone-fields-ar 390,844 "$B/app/fields"
shot 18-phone-tasks-ar 390,844 "$B/app/tasks"

# --- the same dashboard in English ---
shot _lang 1280,900 "$B/lang/en?next=/app"
shot 19-dashboard-en 1280,950 "$B/app"
shot 20-fields-en 1280,1100 "$B/app/fields"
shot 21-field-form-en 1280,1100 "$B/app/fields?new=1"
shot 22-tasks-en 1280,1000 "$B/app/tasks"
shot 23-admin-en 1280,1100 "$B/app/admin"
shot 24-reports-en 1280,1000 "$B/app/reports"
shot 25-phone-dashboard-en 390,844 "$B/app"
shot 26-phone-tasks-en 390,844 "$B/app/tasks"

# --- other widths (still the farm manager) ---
shot 27-tablet-fields-ar 768,1000 "$B/lang/ar?next=/app/fields"
shot 28-tablet-tasks-ar 768,1000 "$B/app/tasks"
shot 29-wide-dashboard-ar 1920,1000 "$B/app"
shot 30-narrow-375-fields-ar 375,812 "$B/app/fields"
shot 31-narrow-375-tasks-ar 375,812 "$B/app/tasks"
shot 32-narrow-375-landing-ar 375,812 "$B/lang/ar?next=/"

# --- phone apps (last: these switch the signed-in user) ---
shot 33-phone-agent-ar 390,844 "$B/lang/ar?next=/login/demo/agent"
shot 34-phone-owner-ar 390,844 "$B/lang/ar?next=/login/demo/client"
shot 35-phone-agent-en 390,844 "$B/lang/en?next=/login/demo/agent"
shot 36-phone-owner-en 390,844 "$B/lang/en?next=/login/demo/client"
rm -rf "$P"
echo "screenshots written to docs/screenshots"
