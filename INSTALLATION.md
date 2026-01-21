# Installation & Testing Guide

## Prerequisites
- Node.js and npm installed
- Google Chrome browser
- Basic terminal/command line knowledge

## Installation Steps

### 1. Clone and Build

```bash
# Navigate to the project directory
cd missing-arc

# Install dependencies
npm install

# Build the extension
npm run build
```

This will create a `dist/` folder with the compiled extension.

### 2. Load Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" using the toggle in the top-right corner
3. Click "Load unpacked" button
4. Select the `dist/` folder from this project
5. The extension should now appear in your extensions list

### 3. Verify Installation

- You should see "Recent Tabs Switcher" in your extensions
- A welcome page should open automatically
- The extension icon should appear in your toolbar (optional)

## Testing the Extension

### Basic Functionality Test

1. **Open Multiple Tabs**
   - Open at least 3-4 different websites in separate tabs
   - Switch between them by clicking on different tabs

2. **Test Forward Cycling**
   - Press and hold `Ctrl` (or `Control` on Mac)
   - While holding `Ctrl`, press `~` (tilde/backtick key)
   - You should see the visual picker appear
   - Press `~` again (while still holding `Ctrl`) to cycle through tabs
   - Release `Ctrl` to switch to the selected tab

3. **Test Reverse Cycling**
   - Press and hold `Ctrl+Shift`
   - Press `~` to cycle backward through recent tabs
   - Release `Ctrl` to commit the selection

### Edge Cases to Test

1. **Not Enough Tabs**
   - Close tabs until you have only 1 or 2
   - Try using `Ctrl+~`
   - Should show "Not enough tabs to switch" message

2. **Tab Closed During Cycling**
   - Start cycling with `Ctrl+~`
   - While picker is visible, close one of the tabs in the list
   - Picker should update automatically

3. **Window Management**
   - Open multiple Chrome windows
   - Verify each window has independent MRU tracking
   - Tabs from other windows should not appear in the picker

4. **Incognito Mode**
   - Open an incognito window
   - The extension should work independently in incognito
   - Incognito tabs should never mix with regular tabs

5. **System Pages**
   - Try using the extension on `chrome://extensions/`
   - Try on `chrome://settings/`
   - Extension should track these tabs but may not show picker UI

### Settings Configuration Test

1. **Access Settings**
   - Right-click the extension icon → "Options"
   - Or go to `chrome://extensions/` and click "Details" → "Extension options"

2. **Change Number of Tabs**
   - Adjust the "Number of tabs to track" slider
   - Open many tabs and verify only the configured number are tracked

3. **Change Picker Position**
   - Change between center, top, and bottom
   - Test with `Ctrl+~` to see position change

4. **Theme Settings**
   - Try auto, light, and dark themes
   - Verify visual appearance changes

5. **Keyboard Shortcuts** (Optional)
   - Try customizing keyboard shortcuts
   - Note: Some limitations due to Chrome's extension API

### Performance Test

1. **Many Tabs Open**
   - Open 20+ tabs
   - Try cycling with `Ctrl+~`
   - Should still feel smooth (< 100ms to show picker)

2. **Rapid Cycling**
   - Press `~` rapidly while holding `Ctrl`
   - Should cycle smoothly without lag or errors

3. **Check Console**
   - Open DevTools (F12) on any page
   - Look for errors in console
   - No errors should appear during normal usage

## Common Issues & Solutions

### Issue: Picker doesn't appear
**Solutions:**
- Make sure you have at least 2 tabs open
- Check that you're pressing `Ctrl` (not `Cmd` on Mac)
- Try on a regular webpage (not chrome:// pages)
- Check browser console for errors

### Issue: Wrong tabs shown
**Solutions:**
- MRU list builds up as you use Chrome
- Try switching between tabs a few times to build history
- Check settings for number of tabs tracked

### Issue: Extension not loading
**Solutions:**
- Make sure you ran `npm run build`
- Verify you selected the `dist/` folder, not the project root
- Check for errors on `chrome://extensions/`
- Try rebuilding: `npm run clean && npm run build`

### Issue: Keyboard shortcut conflicts
**Solutions:**
- Other extensions may use `Ctrl+~`
- Try customizing the shortcut in settings
- Check Chrome's native shortcuts: `chrome://extensions/shortcuts`

## Development Mode

### Watch Mode for Development

```bash
npm run watch
```

This will rebuild automatically when you make changes to source files.

### Reload Extension After Changes

After rebuilding:
1. Go to `chrome://extensions/`
2. Click the reload icon (🔄) on the extension card
3. Refresh any open tabs to load updated content script

### Debugging

**Background Script:**
- Go to `chrome://extensions/`
- Click "Errors" button (if any errors)
- Click "service worker" link to open DevTools

**Content Script:**
- Open DevTools (F12) on any webpage
- Check Console tab for errors
- Content script logs will appear here

**Storage:**
- Open DevTools → Application tab → Storage
- Check "Local Storage" for extension data
- Check "Sync Storage" for settings

## Browser Console Commands

Useful commands for testing in the browser console:

```javascript
// Check extension messages
chrome.runtime.sendMessage({type: 'START_CYCLING'}, console.log);

// Clear all MRU data (for testing)
chrome.storage.local.clear();

// View current settings
chrome.storage.sync.get(null, console.log);
```

## Next Steps

1. Use the extension naturally for a day to find UX issues
2. Test on different websites (including slow-loading pages)
3. Try in various scenarios (many tabs, different windows, etc.)
4. Report any bugs or suggestions for improvement

## Uninstalling

To remove the extension:
1. Go to `chrome://extensions/`
2. Find "Recent Tabs Switcher"
3. Click "Remove"
4. Confirm removal

All extension data (MRU history, settings) will be deleted.
