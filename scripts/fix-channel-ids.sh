#!/bin/bash
# Fix bad channel IDs by verifying via Supadata and scraping YouTube for correct ones.
# Usage: bash scripts/fix-channel-ids.sh
#
# Steps per channel:
#   1. Test stored ID against Supadata (limit=1)
#   2. If GOOD → skip
#   3. If BAD → try to scrape correct ID from youtube.com/@<handle>
#   4. If found and different → UPDATE the DB row
#
# Rate limits: 0.6s between Supadata calls, 2s between YouTube scrapes.

set -euo pipefail
cd "$(dirname "$0")/.."

DB="data/outlier-scanner.db"
API_KEY=$(grep SUPADATA_API_KEY .env.local | cut -d= -f2)

if [ -z "$API_KEY" ]; then echo "No SUPADATA_API_KEY in .env.local"; exit 1; fi

good=0
fixed=0
manual=0
already_bad_but_fixed=0
failed=0
total=0

# Derive YouTube handle guesses from channel name
# Returns newline-separated list of handles to try
guess_handles() {
  local name="$1"
  local handles=()

  # As-is (e.g. "MKBHD" → @MKBHD)
  handles+=("$name")

  # Remove spaces (e.g. "Matt Wolfe" → "MattWolfe")
  local nospace="${name// /}"
  handles+=("$nospace")

  # Lowercase no spaces
  handles+=("$(echo "$nospace" | tr '[:upper:]' '[:lower:]')")

  # Replace spaces with hyphens, underscores
  handles+=("${name// /-}")
  handles+=("${name// /_}")

  # Common YouTube handle patterns
  # "My First Million" → "MyFirstMillionPod", "myfirstmillion"
  # "Think Media" → "ThinkMedia", "thinkmedia"

  # Print unique handles
  printf '%s\n' "${handles[@]}" | sort -u
}

# Scrape externalId from a YouTube page
scrape_youtube_id() {
  local handle="$1"
  local url="https://www.youtube.com/@${handle}"
  local html
  html=$(curl -sL --max-time 10 \
    -H "User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
    -H "Accept-Language: en-US,en;q=0.9" \
    "$url" 2>/dev/null) || return 1

  # Extract externalId from page source
  local ext_id
  ext_id=$(echo "$html" | grep -o '"externalId":"[^"]*"' | head -1 | cut -d'"' -f4)

  if [ -n "$ext_id" ] && [[ "$ext_id" == UC* ]]; then
    echo "$ext_id"
    return 0
  fi
  return 1
}

# Test if Supadata recognises a channel ID
test_supadata() {
  local cid="$1"
  local resp
  resp=$(curl -s --max-time 10 \
    -H "x-api-key: $API_KEY" \
    "https://api.supadata.ai/v1/youtube/channel/videos?id=${cid}&type=all&limit=1" 2>/dev/null)

  local count
  count=$(echo "$resp" | python3 -c "
import sys, json
try:
  d = json.load(sys.stdin)
  print(len(d.get('videoIds', [])) + len(d.get('shortIds', [])))
except:
  print(0)
" 2>/dev/null)

  [ "$count" -gt 0 ] 2>/dev/null
}

echo "========================================"
echo "  Channel ID Fixer — $(date)"
echo "========================================"
echo ""

# Read all unscanned channels
while IFS='|' read -r old_id name; do
  total=$((total + 1))

  # Step 1: Test stored ID
  sleep 0.6
  if test_supadata "$old_id"; then
    echo "GOOD    | $name | $old_id"
    good=$((good + 1))
    continue
  fi

  # Step 2: Bad ID — try YouTube scraping
  echo -n "BAD     | $name | $old_id → "

  found_new=false
  for handle in $(guess_handles "$name"); do
    sleep 2
    new_id=$(scrape_youtube_id "$handle" 2>/dev/null) || continue

    if [ -n "$new_id" ]; then
      if [ "$new_id" = "$old_id" ]; then
        # YouTube confirms the ID but Supadata doesn't like it
        echo "CONFIRMED BAD (YouTube says $new_id but Supadata rejects it)"
        failed=$((failed + 1))
        found_new=true
        break
      fi

      # Test the new ID against Supadata
      sleep 0.6
      if test_supadata "$new_id"; then
        # Update DB: need to handle potential PK conflict
        # First check if new_id already exists
        existing=$(sqlite3 "$DB" "SELECT COUNT(*) FROM channels WHERE id = '$new_id';")
        if [ "$existing" -gt 0 ]; then
          echo "CONFLICT (new ID $new_id already exists in DB — deleting old row)"
          sqlite3 "$DB" "DELETE FROM channels WHERE id = '$old_id';"
        else
          sqlite3 "$DB" "UPDATE channels SET id = '$new_id' WHERE id = '$old_id';"
        fi
        echo "FIXED → $new_id (via @$handle)"
        fixed=$((fixed + 1))
        found_new=true
        break
      else
        # New ID also fails Supadata — keep trying other handles
        continue
      fi
    fi
  done

  if ! $found_new; then
    echo "MANUAL (no working handle found)"
    manual=$((manual + 1))
  fi

done < <(sqlite3 "$DB" "SELECT id, name FROM channels WHERE (median_views = 0 OR median_views IS NULL) AND is_active = 1;")

echo ""
echo "========================================"
echo "  SUMMARY"
echo "========================================"
echo "  Total checked:    $total"
echo "  Already good:     $good"
echo "  Fixed:            $fixed"
echo "  Confirmed bad:    $failed (ID correct but Supadata rejects)"
echo "  Need manual fix:  $manual"
echo "========================================"
