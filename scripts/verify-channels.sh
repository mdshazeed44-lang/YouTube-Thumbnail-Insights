#!/bin/bash
# Verify channel IDs by testing Supadata API
# Usage: ./scripts/verify-channels.sh

cd "$(dirname "$0")/.."

API_KEY=$(grep SUPADATA_API_KEY .env.local | cut -d= -f2)
if [ -z "$API_KEY" ]; then echo "No SUPADATA_API_KEY in .env.local"; exit 1; fi

good=0
bad=0

echo "Channel Name | Stored ID | Status"
echo "-------------|-----------|-------"

sqlite3 data/outlier-scanner.db "SELECT id, name FROM channels WHERE (median_views = 0 OR median_views IS NULL) AND is_active = 1 LIMIT 20;" | while IFS='|' read -r cid cname; do
  # Rate limit: 500ms between requests
  sleep 0.6
  
  resp=$(curl -s --max-time 10 \
    -H "x-api-key: $API_KEY" \
    "https://api.supadata.ai/v1/youtube/channel/videos?id=${cid}&type=all&limit=1" 2>&1)
  
  # Check if we got video IDs back
  video_count=$(echo "$resp" | python3 -c "
import sys, json
try:
  d = json.load(sys.stdin)
  vids = len(d.get('videoIds', []))
  shorts = len(d.get('shortIds', []))
  print(vids + shorts)
except:
  print(0)
" 2>/dev/null)
  
  if [ "$video_count" -gt 0 ] 2>/dev/null; then
    echo "GOOD | $cname | $cid | videos=$video_count"
    good=$((good + 1))
  else
    # Extract error detail if available
    err=$(echo "$resp" | python3 -c "
import sys, json
try:
  d = json.load(sys.stdin)
  print(d.get('message', d.get('error', 'no videos')))
except:
  print('parse error')
" 2>/dev/null)
    echo "BAD  | $cname | $cid | $err"
    bad=$((bad + 1))
  fi
done

echo ""
echo "Done."
