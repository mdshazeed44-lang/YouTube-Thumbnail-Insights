#!/bin/bash
# Safe CSS variable migration for remaining files
# Only replaces exact, unambiguous color/style values

cd ~/clawd/youtube-title-analyzer

# Files to process (exclude already migrated TitleTester and MyChannel)
FILES=$(find frontend/src/pages frontend/src/components -name "*.jsx" -type f ! -name "TitleTester.jsx" ! -name "MyChannel.jsx")

echo "🎨 Migrating CSS variables in remaining files..."
echo ""

for file in $FILES; do
  echo "Processing: $(basename $file)"
  
  # Background colors - only exact string matches in style props
  perl -pi -e "s/'#1a1a2e'/'var(--bg-card)'/g" "$file"
  perl -pi -e 's/"#1a1a2e"/"var(--bg-card)"/g' "$file"
  perl -pi -e "s/'#0a0a12'/'var(--bg-primary)'/g" "$file"
  perl -pi -e 's/"#0a0a12"/"var(--bg-primary)"/g' "$file"
  perl -pi -e "s/'#1e1e2e'/'var(--bg-elevated)'/g" "$file"
  perl -pi -e 's/"#1e1e2e"/"var(--bg-elevated)"/g' "$file"
  perl -pi -e "s/'#2a2a3e'/'var(--bg-elevated)'/g" "$file"
  perl -pi -e 's/"#2a2a3e"/"var(--bg-elevated)"/g' "$file"
  perl -pi -e "s/'#1a1a2a'/'var(--bg-elevated)'/g" "$file"
  perl -pi -e 's/"#1a1a2a"/"var(--bg-elevated)"/g' "$file"
  perl -pi -e "s/'#0f0f1a'/'var(--bg-card)'/g" "$file"
  perl -pi -e 's/"#0f0f1a"/"var(--bg-card)"/g' "$file"
  perl -pi -e "s/'#2d2d3f'/'var(--border-default)'/g" "$file"
  perl -pi -e 's/"#2d2d3f"/"var(--border-default)"/g' "$file"
  
  # Text colors
  perl -pi -e "s/'#fff'/'var(--text-primary)'/g" "$file"
  perl -pi -e 's/"#fff"/"var(--text-primary)"/g' "$file"
  perl -pi -e "s/'#ffffff'/'var(--text-primary)'/g" "$file"
  perl -pi -e 's/"#ffffff"/"var(--text-primary)"/g' "$file"
  perl -pi -e "s/'white'/'var(--text-primary)'/g" "$file"
  perl -pi -e 's/"white"/"var(--text-primary)"/g' "$file"
  perl -pi -e "s/'#e5e7eb'/'var(--text-primary)'/g" "$file"
  perl -pi -e 's/"#e5e7eb"/"var(--text-primary)"/g' "$file"
  perl -pi -e "s/'#9ca3af'/'var(--text-secondary)'/g" "$file"
  perl -pi -e 's/"#9ca3af"/"var(--text-secondary)"/g' "$file"
  perl -pi -e "s/'#6b7280'/'var(--text-muted)'/g" "$file"
  perl -pi -e 's/"#6b7280"/"var(--text-muted)"/g' "$file"
  
  # Accent colors
  perl -pi -e "s/'#a855f7'/'var(--accent)'/g" "$file"
  perl -pi -e 's/"#a855f7"/"var(--accent)"/g' "$file"
  perl -pi -e "s/'#8b5cf6'/'var(--accent)'/g" "$file"
  perl -pi -e 's/"#8b5cf6"/"var(--accent)"/g' "$file"
  perl -pi -e "s/'#7c3aed'/'var(--accent)'/g" "$file"
  perl -pi -e 's/"#7c3aed"/"var(--accent)"/g' "$file"
  
  # Success
  perl -pi -e "s/'#22c55e'/'var(--success)'/g" "$file"
  perl -pi -e 's/"#22c55e"/"var(--success)"/g' "$file"
  perl -pi -e "s/'#10b981'/'var(--success)'/g" "$file"
  perl -pi -e 's/"#10b981"/"var(--success)"/g' "$file"
  
  # Warning
  perl -pi -e "s/'#f59e0b'/'var(--warning)'/g" "$file"
  perl -pi -e 's/"#f59e0b"/"var(--warning)"/g' "$file"
  perl -pi -e "s/'#eab308'/'var(--warning)'/g" "$file"
  perl -pi -e 's/"#eab308"/"var(--warning)"/g' "$file"
  
  # Danger
  perl -pi -e "s/'#ef4444'/'var(--danger)'/g" "$file"
  perl -pi -e 's/"#ef4444"/"var(--danger)"/g' "$file"
  
  # Info
  perl -pi -e "s/'#3b82f6'/'var(--info)'/g" "$file"
  perl -pi -e 's/"#3b82f6"/"var(--info)"/g' "$file"
  
  # Border radius - with quotes
  perl -pi -e "s/borderRadius: 8/borderRadius: 'var(--radius-card)'/g" "$file"
  perl -pi -e "s/borderRadius: 6/borderRadius: 'var(--radius-badge)'/g" "$file"
  perl -pi -e "s/borderRadius: 4/borderRadius: 'var(--radius-badge)'/g" "$file"
  perl -pi -e "s/borderRadius: 12/borderRadius: 'var(--radius-card)'/g" "$file"
  
done

echo ""
echo "✅ Migration script complete!"
echo ""
echo "Next steps:"
echo "1. cd frontend && npm run build"
echo "2. Check for build errors"
echo "3. Test the UI"
echo "4. git diff to review changes"
