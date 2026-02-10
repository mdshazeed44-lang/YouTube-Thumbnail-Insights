#!/bin/bash

# Dark Dashboard Pro CSS Variable Migration Script
# This script systematically replaces all hardcoded styles with CSS variables

cd "$(dirname "$0")"

# Find all .jsx files in components and pages
FILES=$(find frontend/src/components frontend/src/pages -name "*.jsx" -type f)

echo "🎨 Starting Dark Dashboard Pro migration..."
echo "📁 Found $(echo "$FILES" | wc -l) .jsx files to process"
echo ""

for file in $FILES; do
  echo "Processing: $file"
  
  # Create backup
  cp "$file" "$file.bak"
  
  # Background colors
  sed -i '' -e "s/#111119/var(--bg-card)/g" \
            -e "s/#12121a/var(--bg-card)/g" \
            -e "s/#1a1a2e/var(--bg-card)/g" \
            -e "s/#1a1a2a/var(--bg-elevated)/g" \
            -e "s/#1e1e2a/var(--bg-elevated)/g" \
            -e "s/#1e1e2e/var(--bg-elevated)/g" \
            -e "s/#2a2a3e/var(--bg-elevated)/g" \
            -e "s/#252540/var(--bg-elevated)/g" \
            -e "s/#16162a/var(--bg-card)/g" \
            -e "s/#0a0a12/var(--bg-primary)/g" \
            -e "s/#0a0a0f/var(--bg-primary)/g" \
            "$file"
  
  # Text colors
  sed -i '' -e "s/'#fff'/var(--text-primary)/g" \
            -e "s/\"#fff\"/var(--text-primary)/g" \
            -e "s/'#ffffff'/var(--text-primary)/g" \
            -e "s/\"#ffffff\"/var(--text-primary)/g" \
            -e "s/'white'/var(--text-primary)/g" \
            -e "s/\"white\"/var(--text-primary)/g" \
            -e "s/#e5e7eb/var(--text-primary)/g" \
            -e "s/#f3f4f6/var(--text-primary)/g" \
            -e "s/#9ca3af/var(--text-secondary)/g" \
            -e "s/#aaa/var(--text-secondary)/g" \
            -e "s/#999/var(--text-secondary)/g" \
            -e "s/#888/var(--text-secondary)/g" \
            -e "s/#6b7280/var(--text-muted)/g" \
            -e "s/#666/var(--text-muted)/g" \
            "$file"
  
  # Accent colors (purple variations)
  sed -i '' -e "s/#a855f7/var(--accent)/g" \
            -e "s/#8b5cf6/var(--accent)/g" \
            -e "s/#7c3aed/var(--accent)/g" \
            -e "s/#6d28d9/var(--accent)/g" \
            -e "s/#9333ea/var(--accent)/g" \
            "$file"
  
  # Success/Green colors
  sed -i '' -e "s/#10b981/var(--success)/g" \
            -e "s/#22c55e/var(--success)/g" \
            -e "s/#16a34a/var(--success)/g" \
            -e "s/#30d158/var(--success)/g" \
            "$file"
  
  # Warning/Orange colors
  sed -i '' -e "s/#f59e0b/var(--warning)/g" \
            -e "s/#eab308/var(--warning)/g" \
            -e "s/#fb923c/var(--warning)/g" \
            "$file"
  
  # Danger/Red colors
  sed -i '' -e "s/#ef4444/var(--danger)/g" \
            -e "s/#dc2626/var(--danger)/g" \
            -e "s/#f87171/var(--danger)/g" \
            "$file"
  
  # Info/Blue colors
  sed -i '' -e "s/#3b82f6/var(--info)/g" \
            -e "s/#2563eb/var(--info)/g" \
            -e "s/#60a5fa/var(--info)/g" \
            "$file"
  
  # Border radius values
  sed -i '' -e "s/borderRadius: 8/borderRadius: 'var(--radius-card)'/g" \
            -e "s/borderRadius: 6/borderRadius: 'var(--radius-badge)'/g" \
            -e "s/borderRadius: 4/borderRadius: 'var(--radius-badge)'/g" \
            -e "s/borderRadius: 12/borderRadius: 'var(--radius-card)'/g" \
            -e "s/borderRadius: 20/borderRadius: 'var(--radius-pill)'/g" \
            "$file"
  
  # Font families
  sed -i '' -e "s/\"'Inter', -apple-system, sans-serif\"/var(--font-primary)/g" \
            -e "s/'Inter', -apple-system, sans-serif/var(--font-primary)/g" \
            -e "s/'-apple-system, BlinkMacSystemFont, sans-serif'/var(--font-primary)/g" \
            "$file"
  
  # Add transitions where missing (common patterns)
  # This is complex and might need manual review, so we'll skip automated transition injection
  
done

echo ""
echo "✅ Migration complete!"
echo "📝 Backups saved with .bak extension"
echo ""
echo "Next steps:"
echo "1. Review changes: git diff"
echo "2. Test build: cd frontend && npm run build"
echo "3. If good, remove backups: find frontend/src -name '*.bak' -delete"
echo "4. If bad, restore: find frontend/src -name '*.bak' -exec bash -c 'mv \"\$0\" \"\${0%.bak}\"' {} \;"
