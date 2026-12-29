#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
mkdir -p docs/screenshots
P=$(mktemp -d)
shot(){ google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=7000 --user-data-dir="$P" --window-size=$2 --screenshot="docs/screenshots/$1.png" "$3" 2>/dev/null; }
shot 01-landing 1440,950 "http://localhost:3000/"
shot 02-login 1440,950 "http://localhost:3000/login"
shot 03-dashboard 1440,1000 "http://localhost:3000/login/demo/admin"
shot 04-dashboard 1440,1000 "http://localhost:3000/app"
shot 05-fields 1440,1000 "http://localhost:3000/app/fields"
shot 06-crops 1440,1000 "http://localhost:3000/app/crops"
shot 07-tasks 1440,1000 "http://localhost:3000/app/tasks"
shot 08-inputs 1440,1000 "http://localhost:3000/app/inputs"
shot 09-irrigation 1440,1000 "http://localhost:3000/app/irrigation"
shot 10-pests 1440,1000 "http://localhost:3000/app/pests"
shot 11-livestock 1440,1000 "http://localhost:3000/app/livestock"
shot 12-harvest 1440,1000 "http://localhost:3000/app/harvest"
shot 13-finance 1440,1000 "http://localhost:3000/app/finance"
shot 14-reports 1440,1000 "http://localhost:3000/app/reports"
shot 15-admin 1440,1000 "http://localhost:3000/app/admin"
shot 16-mobile-agent 420,900 "http://localhost:3000/login/demo/agent"
shot 17-mobile-client 420,900 "http://localhost:3000/login/demo/client"
shot r-768 768,1100 "http://localhost:3000/"
shot r-1024 1024,1100 "http://localhost:3000/login/demo/admin"
shot r-1920 1920,1100 "http://localhost:3000/login/demo/admin"
shot r-390 390,844 "http://localhost:3000/"
rm -rf "$P"
