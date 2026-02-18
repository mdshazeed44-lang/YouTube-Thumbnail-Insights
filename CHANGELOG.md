# Changelog

All notable changes to the YouTube Title Analyzer will be documented in this file.

## [Unreleased] - strategy-lab branch

### 2026-02-18 - Strategy Lab Sub-Tabs

#### Changed
- **BREAKING UI CHANGE**: Replaced left sidebar navigation with horizontal sub-tab bar in Strategy Lab
- Improved UX by breaking single long-scroll page into 3 organized tabs
- Only active tab content is now rendered (performance improvement)
- Sub-tab bar is sticky below the main header for easy navigation

#### Added
- Horizontal sub-tab navigation with 3 tabs:
  - 📚 **Reference** (default): Hook Patterns, Title Formulas, Power Words, Thumbnail Guide, QuickTips
  - 🛠️ **Tools**: Title Psychology Analyzer, BEN Score Calculator, Title Flip Timer, 3-Second Thumbnail Test, Formula Worksheet, Retention Analyzer, Coming Soon
  - 📋 **Workflows**: Packaging Workflow, Pre-Production Checklist, CTR Matrix, Retention Benchmarks, A/B Testing Guide
- React state management for active tab tracking
- Hover effects and visual feedback on tab buttons

#### Technical
- Modified: `frontend/src/pages/StrategyLab.jsx`
- Removed: Sidebar navigation system and scroll-spy logic
- Added: Tab-based conditional rendering
- Theme: Purple accent (#B58AF6), dark background (#1B1B1F)
- Build: Vite builds successfully with zero errors

---

## Format
This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
