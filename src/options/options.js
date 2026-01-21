// Options page logic
import { getSettings, saveSettings, resetSettings } from '../utils/storage.js';

// DOM elements
let maxTabsInput;
let maxTabsValue;
let pickerPositionSelect;
let themeSelect;
let forwardShortcutInput;
let backwardShortcutInput;
let saveBtn;
let resetBtn;
let statusMessage;

// Shortcut recording state
let recordingShortcut = null;
let recordedKeys = new Set();

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Get DOM elements
  maxTabsInput = document.getElementById('maxTabs');
  maxTabsValue = document.getElementById('maxTabsValue');
  pickerPositionSelect = document.getElementById('pickerPosition');
  themeSelect = document.getElementById('theme');
  forwardShortcutInput = document.getElementById('forwardShortcut');
  backwardShortcutInput = document.getElementById('backwardShortcut');
  saveBtn = document.getElementById('saveBtn');
  resetBtn = document.getElementById('resetBtn');
  statusMessage = document.getElementById('statusMessage');

  // Load current settings
  await loadSettings();

  // Setup event listeners
  setupEventListeners();
});

// Load settings from storage
async function loadSettings() {
  const settings = await getSettings();

  maxTabsInput.value = settings.maxTabs;
  maxTabsValue.textContent = settings.maxTabs;
  pickerPositionSelect.value = settings.pickerPosition;
  themeSelect.value = settings.theme;
  forwardShortcutInput.value = settings.forwardShortcut;
  backwardShortcutInput.value = settings.backwardShortcut;
}

// Setup event listeners
function setupEventListeners() {
  // Max tabs slider
  maxTabsInput.addEventListener('input', (e) => {
    maxTabsValue.textContent = e.target.value;
  });

  // Shortcut inputs
  forwardShortcutInput.addEventListener('click', () => {
    startRecordingShortcut('forward');
  });

  backwardShortcutInput.addEventListener('click', () => {
    startRecordingShortcut('backward');
  });

  // Keyboard events for shortcut recording
  document.addEventListener('keydown', handleShortcutKeyDown);
  document.addEventListener('keyup', handleShortcutKeyUp);

  // Save button
  saveBtn.addEventListener('click', handleSave);

  // Reset button
  resetBtn.addEventListener('click', handleReset);
}

// Start recording a keyboard shortcut
function startRecordingShortcut(type) {
  recordingShortcut = type;
  recordedKeys.clear();

  const input = type === 'forward' ? forwardShortcutInput : backwardShortcutInput;
  input.value = 'Press keys...';
  input.classList.add('recording');
}

// Stop recording a keyboard shortcut
function stopRecordingShortcut() {
  const input = recordingShortcut === 'forward' ? forwardShortcutInput : backwardShortcutInput;
  input.classList.remove('recording');
  recordingShortcut = null;
  recordedKeys.clear();
}

// Handle keydown during shortcut recording
function handleShortcutKeyDown(e) {
  if (!recordingShortcut) return;

  e.preventDefault();
  e.stopPropagation();

  // Add key to recorded keys
  recordedKeys.add(e.key);

  // Build shortcut string
  const shortcut = buildShortcutString(recordedKeys);
  const input = recordingShortcut === 'forward' ? forwardShortcutInput : backwardShortcutInput;
  input.value = shortcut;
}

// Handle keyup during shortcut recording
function handleShortcutKeyUp(e) {
  if (!recordingShortcut) return;

  e.preventDefault();
  e.stopPropagation();

  // If all keys are released, finish recording
  if (recordedKeys.size > 0) {
    // Wait a bit to see if user presses more keys
    setTimeout(() => {
      if (recordingShortcut) {
        stopRecordingShortcut();
      }
    }, 500);
  }
}

// Build shortcut string from recorded keys
function buildShortcutString(keys) {
  const modifiers = [];
  let mainKey = '';

  keys.forEach(key => {
    if (key === 'Control') {
      modifiers.push('Ctrl');
    } else if (key === 'Shift') {
      modifiers.push('Shift');
    } else if (key === 'Alt') {
      modifiers.push('Alt');
    } else if (key === 'Meta') {
      modifiers.push('Meta');
    } else {
      // Main key
      mainKey = key === '`' ? '~' : key.toUpperCase();
    }
  });

  if (!mainKey) return modifiers.join('+');
  return [...modifiers, mainKey].join('+');
}

// Save settings
async function handleSave() {
  try {
    const settings = {
      maxTabs: parseInt(maxTabsInput.value),
      pickerPosition: pickerPositionSelect.value,
      theme: themeSelect.value,
      forwardShortcut: forwardShortcutInput.value,
      backwardShortcut: backwardShortcutInput.value,
    };

    await saveSettings(settings);
    showStatus('Settings saved successfully!', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    showStatus('Failed to save settings', 'error');
  }
}

// Reset to defaults
async function handleReset() {
  if (confirm('Are you sure you want to reset all settings to defaults?')) {
    try {
      await resetSettings();
      await loadSettings();
      showStatus('Settings reset to defaults', 'success');
    } catch (error) {
      console.error('Error resetting settings:', error);
      showStatus('Failed to reset settings', 'error');
    }
  }
}

// Show status message
function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message show ${type}`;

  setTimeout(() => {
    statusMessage.classList.remove('show');
  }, 3000);
}
