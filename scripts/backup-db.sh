#!/bin/bash
BACKUP_DIR="$HOME/clawd/youtube-title-analyzer/backups"
DATE=$(date +%Y-%m-%d)
mkdir -p "$BACKUP_DIR"

# Find and backup all .db files in server/ directory
for db in ~/clawd/youtube-title-analyzer/server/*.db ~/clawd/youtube-title-analyzer/*.db ~/clawd/youtube-title-analyzer/data/*.db; do
  [ -f "$db" ] || continue
  name=$(basename "$db" .db)
  cp "$db" "$BACKUP_DIR/${name}-${DATE}.db"
  echo "Backed up: $db → $BACKUP_DIR/${name}-${DATE}.db ($(du -h "$db" | cut -f1))"
done

# Remove backups older than 7 days
find "$BACKUP_DIR" -name "*.db" -mtime +7 -delete
echo "Cleanup complete. Current backups:"
ls -lh "$BACKUP_DIR"/*.db 2>/dev/null
