# Product Requirements Document: Recent Tabs Switcher

## Overview
A Chrome browser extension that enables Arc-like tab switching based on most recently used (MRU) order, activated via keyboard shortcut with visual feedback.

## Problem Statement
Chrome's default tab navigation (Ctrl+Tab) cycles through tabs in their visual order in the tab bar, not in the order they were most recently used. This makes it difficult to quickly switch between tabs you're actively working with, especially when they're not adjacent in the tab bar.

## Solution
Build a Chrome extension that maintains an MRU (Most Recently Used) list of tabs and provides a keyboard-driven switcher with visual feedback, similar to Arc browser's tab switching or OS-level Alt+Tab/Cmd+Tab behavior.

---

## Core Features

### 1. MRU Tab Tracking
- **Behavior**: Track the last 10 tabs visited within the current window
- **Scope**: Per-window tracking (each Chrome window maintains its own MRU list)
- **Events**: Update MRU order when:
  - User switches to a tab (clicks, keyboard navigation, etc.)
  - User creates a new tab (add to front of MRU list)
  - User closes a tab (remove from MRU list)
- **Persistence**: MRU state should persist across browser sessions
- **Incognito**: Support incognito mode with separate MRU tracking
- **Tab Inclusion**: Include ALL tabs, including chrome:// system pages

### 2. Keyboard Shortcut Navigation
- **Default Shortcut**: `Ctrl+~` on all platforms (PC and Mac)
  - Note: On Mac, this uses the physical Control key, NOT Command key
  - Command+~ is reserved for system-level window cycling on macOS
- **Behavior**:
  - Press and hold `Ctrl`, then press `~` to cycle forward through MRU list
  - Release `Ctrl` to commit the tab switch
  - While holding `Ctrl`, pressing `~` multiple times cycles through tabs
- **Reverse Cycling**: `Ctrl+Shift+~` cycles backwards through MRU list
- **Customization**: Allow users to customize keyboard shortcuts via settings

### 3. Visual Tab Picker
- **Design**: Minimalist aesthetic (clean, simple, Arc-like)
- **Trigger**: Display when user initiates tab switching (presses `Ctrl+~`)
- **Dismiss**: Hide when user releases `Ctrl` key
- **Visual Elements**:
  - Overlay/popup showing list of recent tabs
  - Tab information displayed:
    - Favicon (16x16px)
    - Page title (truncated with ellipsis if needed)
  - Highlight current selection with subtle background
  - Show position indicator (e.g., "3 of 10")
- **Position**: Centered on screen (configurable in settings)
- **Performance**: Must render in < 100ms

### 4. Settings Page
- **Keyboard Shortcuts**:
  - Customize forward cycling shortcut (default: `Ctrl+~`)
  - Customize backward cycling shortcut (default: `Ctrl+Shift+~`)
- **MRU List Size**:
  - Configure number of tabs to track (default: 10, range: 5-20)
- **Visual Picker Options**:
  - Picker position (center, top, bottom)
  - Theme (light, dark, auto)
- **Future**:
  - Toggle cross-window support (not in initial release)
  - Enable/disable thumbnails (not in initial release)

---

## Technical Requirements

### Extension Components

#### 1. Background Script (Service Worker)
- **Responsibilities**:
  - Track tab activation events (`chrome.tabs.onActivated`)
  - Track tab creation events (`chrome.tabs.onCreated`)
  - Track tab closure events (`chrome.tabs.onRemoved`)
  - Maintain MRU list per window (in-memory + storage)
  - Handle keyboard command events
  - Manage cycling state (current index, direction)
  - Store/retrieve MRU state from chrome.storage
  - Communicate with content scripts

#### 2. Content Script
- **Responsibilities**:
  - Inject visual picker UI into active tab
  - Listen for keyboard events (keydown/keyup for Ctrl detection)
  - Render and update picker UI based on messages from background
  - Handle picker show/hide/update animations
  - Communicate selection changes to background script

#### 3. Settings Page
- **Responsibilities**:
  - UI for configuring shortcuts and preferences
  - Save settings to chrome.storage.sync (syncs across devices)
  - Validate user inputs (shortcut conflicts, range limits)
  - Apply settings in real-time

#### 4. Welcome Page
- **Responsibilities**:
  - First-time user onboarding
  - Tutorial on how to use `Ctrl+~`
  - Link to settings page
  - Quick start guide

### Manifest V3 Requirements
- **Permissions**:
  - `tabs`: Access tab information and switching
  - `storage`: Persist MRU state and settings
  - `commands`: Register keyboard shortcuts (if applicable)
- **Host Permissions**: `<all_urls>` for content script injection
- **Background**: Service worker for event handling
- **Incognito**: `"split"` mode for separate incognito tracking

### Data Structures

```javascript
// MRU State (per window)
{
  windowId: number,
  tabs: [
    {
      tabId: number,
      title: string,
      url: string,
      favIconUrl: string,
      timestamp: number
    }
  ],
  currentIndex: number,      // During active cycling
  isPickerActive: boolean    // Whether picker is currently shown
}

// Settings (synced across devices)
{
  maxTabs: number,              // default: 10, range: 5-20
  forwardShortcut: string,      // default: "Ctrl+~"
  backwardShortcut: string,     // default: "Ctrl+Shift+~"
  pickerPosition: string,       // default: "center" (center/top/bottom)
  theme: string                 // default: "auto" (auto/light/dark)
}
```

---

## User Experience Flow

### First-Time Install
1. Extension installed, welcome page opens
2. User granted permission to access tabs
3. Brief tutorial shows how to use `Ctrl+~`
4. MRU tracking begins automatically

### Typical Usage
1. User browses normally, extension tracks tab visits in background
2. User presses and holds `Ctrl`, then presses `~`
3. Visual picker appears showing recent tabs (with current tab at index 0)
4. User presses `~` again (while holding `Ctrl`) to cycle to next tab
5. Picker updates to highlight selected tab
6. User releases `Ctrl` to switch to selected tab
7. Picker disappears, selected tab becomes active and moves to top of MRU

### Settings Configuration
1. User right-clicks extension icon → "Options"
2. Settings page opens
3. User modifies preferences (shortcuts, MRU size, theme, etc.)
4. Changes saved automatically to chrome.storage.sync
5. New settings take effect immediately

---

## Edge Cases & Constraints

### Edge Cases to Handle
1. **Closed tabs**: If selected tab is closed while picker is open, skip to next tab
2. **Empty MRU**: If fewer than 2 tabs exist, don't show picker (or show message)
3. **Pinned tabs**: Include in MRU list
4. **System pages**: chrome:// URLs included in MRU, but picker may not show on these pages (no content script injection)
5. **Multiple rapid switches**: Throttle to prevent conflicts
6. **Incognito-regular mixing**: Never mix incognito and regular tabs in MRU
7. **Service worker restart**: Gracefully recover state from storage
8. **User clicks away**: Treat as implicit commit of current selection
9. **Multiple windows**: Each window maintains independent MRU list

### Performance Constraints
- Visual picker must render in < 100ms
- Tab switching must feel instant (< 50ms)
- Minimal memory footprint (limit MRU list size)
- No impact on browsing performance when not active

### Browser Limitations
- Cannot inject content scripts into chrome:// pages
- Must handle these pages gracefully (include in MRU but may not show picker)
- Keyboard shortcuts may conflict with existing Chrome shortcuts
- Service worker may be terminated by browser (must handle state recovery)
- Chrome's commands API has limited key support (may need content script detection)

---

## Success Metrics
1. **Adoption**: Number of active users
2. **Engagement**: Daily average shortcuts triggered per user
3. **Retention**: 7-day and 30-day retention rates
4. **Performance**: Average time to switch tabs (< 50ms target)
5. **User Satisfaction**: Chrome Web Store rating (target: 4.5+)
6. **Error Rate**: Track and minimize errors (tab not found, picker failures, etc.)

---

## Technical Challenges & Solutions

### Challenge 1: Detecting Ctrl Key Release
**Problem**: Need to detect when user releases Ctrl key to commit switch

**Solution**: Content script listens for `keyup` events and messages background script when Ctrl is released

### Challenge 2: Custom Keyboard Shortcut (Ctrl+~)
**Problem**: Chrome's commands API has limited key support, may not support `~`

**Solution**: 
- Option A: Use content script to detect key combo directly (more flexible)
- Option B: Register closest available command in manifest, allow customization
- Decision: Use content script detection for full control

### Challenge 3: Service Worker Lifecycle (Manifest V3)
**Problem**: Service workers can terminate, losing in-memory state

**Solution**:
- Persist MRU state to storage on every update (debounced)
- Restore state when service worker wakes up
- Use message passing to keep worker alive during active cycling

### Challenge 4: Content Script on System Pages
**Problem**: Cannot inject content scripts into chrome:// URLs

**Solution**:
- Track system tabs in MRU (background can still access tab info)
- Show picker on other tabs that allow content scripts
- Display system tabs in picker list but with awareness they're restricted
- Consider fallback UI for system pages (extension popup, etc.)

---

## Development Phases

### Phase 1: MVP (Core Functionality) - Weeks 1-2
- ✓ Project setup (git, build config, folder structure)
- ✓ Manifest.json with Manifest V3 configuration
- ✓ Background service worker with MRU tracking
- ✓ Content script for visual picker injection
- ✓ Keyboard event handling (Ctrl detection)
- ✓ Storage persistence (chrome.storage.local)
- ✓ Forward cycling only
- ✓ Basic minimalist picker UI

**Deliverable**: Working extension that tracks MRU and switches tabs with Ctrl+~

### Phase 2: Enhanced UX - Weeks 3-4
- ✓ Reverse cycling (Ctrl+Shift+~)
- ✓ Settings page with customization options
- ✓ Improved picker design (animations, themes)
- ✓ Incognito mode support
- ✓ chrome.storage.sync for settings
- ✓ Integration testing

**Deliverable**: Polished extension with full feature set and customization

### Phase 3: Polish & Optimization - Weeks 5-6
- ✓ Edge case handling (all scenarios listed above)
- ✓ Performance optimization (< 100ms render, < 50ms switch)
- ✓ Welcome/onboarding page
- ✓ Accessibility improvements (ARIA, keyboard nav)
- ✓ Extension icons and assets
- ✓ README and documentation
- ✓ Comprehensive testing
- ✓ Chrome Web Store preparation

**Deliverable**: Production-ready extension for Chrome Web Store

---

## Future Enhancements (Post V1.0)
- Cross-window tab switching (global MRU across all windows)
- Tab search/filter within picker
- Tab preview thumbnails
- Closed tab recovery integration (Ctrl+Shift+T)
- Tab grouping awareness
- Exclude specific sites from MRU
- Analytics for tab switching patterns
- Keyboard shortcuts for jumping to specific positions (Ctrl+1, Ctrl+2, etc.)
- Export/import MRU history

---

## Open Questions (Resolved)

### Q1: Should we exclude certain tab types from MRU?
**Decision**: Include ALL tabs, including system pages. Handle gracefully where content scripts can't be injected.

### Q2: Keyboard shortcut registration method?
**Decision**: Use content script for key detection to support Ctrl+~ directly without API limitations.

### Q3: Tab thumbnails in initial release?
**Decision**: No thumbnails in V1.0. Keep minimalist design. Add in future version if users request.

### Q4: Extension name?
**Working name**: "Recent Tabs Switcher"
**Alternative**: "Tab Jumper", "QuickTab", "MRU Tabs"
**Decision**: TBD - can finalize before Chrome Web Store submission

### Q5: MRU initialization on install?
**Decision**: Start fresh on install. Don't seed with existing tabs to avoid unpredictable initial order.

---

## Build Configuration

### Build Tools
- **Bundler**: esbuild (fast, minimal configuration)
- **Package Manager**: npm
- **No TypeScript** (can add later if needed)
- **No Framework** (vanilla JS for minimal overhead)

### Build Process
1. Bundle background service worker
2. Bundle content script
3. Bundle options page scripts
4. Copy static files (HTML, CSS, manifest, icons)
5. Minify for production

### Project Structure
```
missing-arc/
├── manifest.json
├── package.json
├── .gitignore
├── README.md
├── PRD.md
├── src/
│   ├── background/
│   │   └── service-worker.js
│   ├── content/
│   │   ├── picker.js
│   │   └── picker.css
│   ├── options/
│   │   ├── options.html
│   │   ├── options.js
│   │   └── options.css
│   ├── welcome/
│   │   ├── welcome.html
│   │   ├── welcome.js
│   │   └── welcome.css
│   └── utils/
│       └── storage.js
├── icons/
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
└── dist/ (build output)
```

---

## Dependencies
- **Runtime**: Chrome Extensions Manifest V3 API
- **Development**: 
  - esbuild (bundler)
  - npm-run-all (script runner)
  - Basic development server (optional)
- **No external runtime dependencies** (vanilla JS only)

---

## Timeline Estimate
- **Phase 1 (MVP)**: 2-3 weeks
- **Phase 2 (Enhanced UX)**: 1-2 weeks  
- **Phase 3 (Polish)**: 1 week
- **Total**: 4-6 weeks for full V1.0 release

---

## Appendix: Similar Products
- **Arc Browser**: Built-in recent tabs switching (inspiration)
- **Quick Tabs Chrome Extension**: Alternative implementation
- **TabJump**: Another MRU-based tab switcher
- **OS-level**: Alt+Tab (Windows), Cmd+Tab (Mac), Alt+Esc (Linux)

---

## Document Version
- **Version**: 1.0
- **Last Updated**: January 21, 2026
- **Status**: Approved - Ready for Implementation
