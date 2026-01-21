// Storage utilities for persisting MRU state and settings

const STORAGE_KEYS = {
  MRU_STATE: 'mruState',
  SETTINGS: 'settings',
};

const DEFAULT_SETTINGS = {
  maxTabs: 10,
  forwardShortcut: 'Ctrl+~',
  backwardShortcut: 'Ctrl+Shift+~',
  pickerPosition: 'center',
  theme: 'auto',
};

// Get MRU state for all windows
export async function getMRUState() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.MRU_STATE);
  return result[STORAGE_KEYS.MRU_STATE] || {};
}

// Save MRU state for all windows
export async function saveMRUState(state) {
  await chrome.storage.local.set({ [STORAGE_KEYS.MRU_STATE]: state });
}

// Get MRU state for a specific window
export async function getWindowMRU(windowId) {
  const state = await getMRUState();
  return state[windowId] || {
    tabs: [],
    currentIndex: 0,
    isPickerActive: false,
  };
}

// Save MRU state for a specific window
export async function saveWindowMRU(windowId, windowState) {
  const state = await getMRUState();
  state[windowId] = windowState;
  await saveMRUState(state);
}

// Get user settings
export async function getSettings() {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(result[STORAGE_KEYS.SETTINGS] || {}) };
}

// Save user settings
export async function saveSettings(settings) {
  await chrome.storage.sync.set({ [STORAGE_KEYS.SETTINGS]: settings });
}

// Get a specific setting
export async function getSetting(key) {
  const settings = await getSettings();
  return settings[key];
}

// Save a specific setting
export async function saveSetting(key, value) {
  const settings = await getSettings();
  settings[key] = value;
  await saveSettings(settings);
}

// Clear MRU state for a specific window (useful for cleanup)
export async function clearWindowMRU(windowId) {
  const state = await getMRUState();
  delete state[windowId];
  await saveMRUState(state);
}

// Clear all MRU state (useful for testing)
export async function clearAllMRU() {
  await chrome.storage.local.remove(STORAGE_KEYS.MRU_STATE);
}

// Reset settings to defaults
export async function resetSettings() {
  await saveSettings(DEFAULT_SETTINGS);
}
