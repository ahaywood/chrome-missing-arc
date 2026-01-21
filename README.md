# Recent Tabs Switcher

A Chrome extension that enables Arc-like tab switching based on Most Recently Used (MRU) order.

## Features

- **MRU Tab Switching**: Switch between tabs in the order you last visited them, not their position in the tab bar
- **Keyboard Shortcuts**: Use `Ctrl+~` to cycle forward and `Ctrl+Shift+~` to cycle backward
- **Visual Picker**: Minimalist overlay showing your recent tabs as you cycle
- **Customizable**: Configure shortcuts, number of tabs to track, and visual preferences
- **Per-Window Tracking**: Each window maintains its own MRU list
- **Incognito Support**: Works in incognito mode with separate tracking

## Installation

### Development Mode

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Load the extension in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

### From Chrome Web Store

Coming soon!

## Usage

1. Browse normally - the extension automatically tracks your tab visits
2. Press and hold `Ctrl`, then press `~` to open the tab picker
3. While holding `Ctrl`, press `~` again to cycle through recent tabs
4. Release `Ctrl` to switch to the selected tab

**Reverse cycling**: Use `Ctrl+Shift+~` to cycle backwards

## Configuration

Right-click the extension icon and select "Options" to customize:

- Keyboard shortcuts
- Number of tabs to track (5-20)
- Visual picker position
- Theme (light/dark/auto)

## Development

```bash
# Install dependencies
npm install

# Build for development
npm run build

# Build and watch for changes
npm run watch

# Clean build directory
npm run clean
```

## Project Structure

```
missing-arc/
├── src/
│   ├── background/       # Service worker for MRU tracking
│   ├── content/          # Visual picker UI
│   ├── options/          # Settings page
│   ├── welcome/          # First-time user page
│   └── utils/            # Shared utilities
├── icons/                # Extension icons
└── dist/                 # Build output
```

## Technical Details

- **Manifest Version**: V3
- **Permissions**: tabs, storage
- **Host Permissions**: <all_urls>
- **Build Tool**: esbuild

## License

MIT

## Credits

Inspired by Arc browser's tab switching functionality.
