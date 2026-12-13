#!/bin/bash
# READ-ONLY. Shows (1) whether nginx adds its own protection in front of /admin and /api/admin, and
# (2) who has requested admin URLs and with what result, from the nginx access logs.
# Prints no cookies, bodies or query strings.
export HOME=/root
echo "== nginx rules that mention admin or basic auth =="
nginx -T 2>/dev/null | grep -nE "location[^{]*admin|auth_basic|allow |deny " | head -20 || true
[ -z "$(nginx -T 2>/dev/null | grep -E 'location[^{]*admin|auth_basic')" ] && echo "(none: nginx does not add its own protection; the app login is the only gate)"
echo
echo "== access logs available =="
ls -1 /var/log/nginx/access.log* 2>/dev/null
echo
read_logs() { for f in /var/log/nginx/access.log*; do case "$f" in *.gz) zcat "$f" ;; *) cat "$f" ;; esac; done 2>/dev/null; }
echo "== oldest and newest entry =="
read_logs | awk '{print $4}' | sed 's/\[//' | sort -t/ -k3,3n -k2,2M -k1,1n | sed -n '1p;$p'
echo
echo "== requests to /admin or /api/admin by status (path only) =="
read_logs | awk '{p=$7; sub(/\?.*/,"",p); if (p ~ /^\/(api\/)?admin/) print $9, p}' | sort | uniq -c | sort -rn | head -40
echo
echo "== source IPs that got a 200 from /api/admin (top 15) =="
read_logs | awk '{p=$7; sub(/\?.*/,"",p); if (p ~ /^\/api\/admin/ && $9==200) print $1}' | sort | uniq -c | sort -rn | head -15
echo
echo "== source IPs that got a 200 from /api/admin/auth or login-less data routes after lockdown date =="
echo "(compare these IPs with your own; an IP you do not recognise on a data route such as contacts, leads or visitantes is worth a closer look)"
