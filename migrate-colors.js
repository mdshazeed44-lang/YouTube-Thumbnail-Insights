#!/usr/bin/env node

// CSS Variable Migration Script for Dark Dashboard Pro
// Systematically replaces hardcoded colors/styles with CSS variables

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Color mappings - ONLY for exact matches in style objects
const colorMappings = {
  // Backgrounds
  "'#111119'": "'var(--bg-card)'",
  '"#111119"': '"var(--bg-card)"',
  "'#12121a'": "'var(--bg-card)'",
  '"#12121a"': '"var(--bg-card)"',
  "'#1a1a2e'": "'var(--bg-card)'",
  '"#1a1a2e"': '"var(--bg-card)"',
  "'#1e1e2e'": "'var(--bg-elevated)'",
  '"#1e1e2e"': '"var(--bg-elevated)"',
  "'#1a1a2a'": "'var(--bg-elevated)'",
  '"#1a1a2a"': '"var(--bg-elevated)"',
  "'#2a2a3e'": "'var(--bg-elevated)'",
  '"#2a2a3e"': '"var(--bg-elevated)"',
  "'#0a0a12'": "'var(--bg-primary)'",
  '"#0a0a12"': '"var(--bg-primary)"',
  "'#0f0f1a'": "'var(--bg-card)'",
  '"#0f0f1a"': '"var(--bg-card)"',
  "'#2d2d3f'": "'var(--border-default)'",
  '"#2d2d3f"': '"var(--border-default)"',
  
  // Text colors
  "'#fff'": "'var(--text-primary)'",
  '"#fff"': '"var(--text-primary)"',
  "'#ffffff'": "'var(--text-primary)'",
  '"#ffffff"': '"var(--text-primary)"',
  "'white'": "'var(--text-primary)'",
  '"white"': '"var(--text-primary)"',
  "'#e5e7eb'": "'var(--text-primary)'",
  '"#e5e7eb"': '"var(--text-primary)"',
  "'#9ca3af'": "'var(--text-secondary)'",
  '"#9ca3af"': '"var(--text-secondary)"',
  "'#6b7280'": "'var(--text-muted)'",
  '"#6b7280"': '"var(--text-muted)"',
  
  // Accent colors
  "'#a855f7'": "'var(--accent)'",
  '"#a855f7"': '"var(--accent)"',
  "'#8b5cf6'": "'var(--accent)'",
  '"#8b5cf6"': '"var(--accent)"',
  "'#7c3aed'": "'var(--accent)'",
  '"#7c3aed"': '"var(--accent)"',
  
  // Success
  "'#22c55e'": "'var(--success)'",
  '"#22c55e"': '"var(--success)"',
  "'#10b981'": "'var(--success)'",
  '"#10b981"': '"var(--success)"',
  
  // Warning
  "'#f59e0b'": "'var(--warning)'",
  '"#f59e0b"': '"var(--warning)"',
  "'#eab308'": "'var(--warning)'",
  '"#eab308"': '"var(--warning)"',
  
  // Danger
  "'#ef4444'": "'var(--danger)'",
  '"#ef4444"': '"var(--danger)"',
  
  // Info
  "'#3b82f6'": "'var(--info)'",
  '"#3b82f6"': '"var(--info)"',
};

// Border radius mappings
const radiusMappings = {
  'borderRadius: 8': "borderRadius: 'var(--radius-card)'",
  'borderRadius: 6': "borderRadius: 'var(--radius-badge)'",
  'borderRadius: 4': "borderRadius: 'var(--radius-badge)'",
  'borderRadius: 12': "borderRadius: 'var(--radius-card)'",
};

function migrateFile(filePath) {
  console.log(`Processing: ${filePath}`);
  
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;
  
  // Apply color mappings
  for (const [oldColor, newVar] of Object.entries(colorMappings)) {
    const regex = new RegExp(oldColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    content = content.replace(regex, newVar);
  }
  
  // Apply border radius mappings
  for (const [oldRadius, newRadius] of Object.entries(radiusMappings)) {
    const regex = new RegExp(oldRadius.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    content = content.replace(regex, newRadius);
  }
  
  // Only write if changed
  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`  ✓ Updated`);
    return true;
  }
  
  console.log(`  - No changes needed`);
  return false;
}

// Find all JSX files
const files = [
  ...glob.sync('frontend/src/pages/*.jsx'),
  ...glob.sync('frontend/src/components/*.jsx')
];

console.log(`🎨 Starting CSS variable migration...`);
console.log(`📁 Found ${files.length} files to process\n`);

let updated = 0;
files.forEach(file => {
  if (migrateFile(file)) {
    updated++;
  }
});

console.log(`\n✅ Migration complete!`);
console.log(`📝 ${updated} files updated`);
console.log(`\nNext: cd frontend && npm run build`);
