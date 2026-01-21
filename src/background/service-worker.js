// Background service worker for MRU tab tracking
import { getWindowMRU, saveWindowMRU, getSettings, clearWindowMRU } from '../utils/storage.js';

// In-memory cache of MRU state (for faster access)
const mruCache = {};

// Initialize extension on install
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Open welcome page on first install
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
  
  // Initialize MRU state for all existing windows
  await initializeMRU();
});

// Initialize MRU state on startup
chrome.runtime.onStartup.addListener(async () => {
  await initializeMRU();
});

// Initialize MRU for all open windows
async function initializeMRU() {
  const windows = await chrome.windows.getAll({ populate: true });
  
  for (const window of windows) {
    // Load existing MRU state from storage
    const windowMRU = await getWindowMRU(window.id);
    
    // If no existing state, initialize with current active tab
    if (windowMRU.tabs.length === 0 && window.tabs.length > 0) {
      const activeTab = window.tabs.find(tab => tab.active);
      if (activeTab) {
        windowMRU.tabs = [{
          tabId: activeTab.id,
          title: activeTab.title,
          url: activeTab.url,
          favIconUrl: activeTab.favIconUrl || '',
          timestamp: Date.now(),
        }];
        await saveWindowMRU(window.id, windowMRU);
      }
    }
    
    // Cache the state
    mruCache[window.id] = windowMRU;
  }
}

// Track tab activation (user switches to a tab)
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const { tabId, windowId } = activeInfo;
  
  try {
    const tab = await chrome.tabs.get(tabId);
    await updateMRU(windowId, tab);
  } catch (error) {
    console.error('Error tracking tab activation:', error);
  }
});

// Track tab creation
chrome.tabs.onCreated.addListener(async (tab) => {
  // Only add to MRU if it becomes active
  if (tab.active && tab.windowId) {
    await updateMRU(tab.windowId, tab);
  }
});

// Track tab removal
chrome.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
  const { windowId, isWindowClosing } = removeInfo;
  
  // If window is closing, we'll handle it in onRemoved for windows
  if (isWindowClosing) return;
  
  try {
    const windowMRU = mruCache[windowId] || await getWindowMRU(windowId);
    
    // Remove tab from MRU list
    windowMRU.tabs = windowMRU.tabs.filter(t => t.tabId !== tabId);
    
    // Update cache and storage
    mruCache[windowId] = windowMRU;
    await saveWindowMRU(windowId, windowMRU);
    
    // If picker was active and we removed the selected tab, notify content script
    if (windowMRU.isPickerActive) {
      const tabs = await chrome.tabs.query({ active: true, windowId });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'TAB_REMOVED',
          tabId,
        }).catch(() => {}); // Ignore errors if content script isn't ready
      }
    }
  } catch (error) {
    console.error('Error handling tab removal:', error);
  }
});

// Track tab updates (title, favicon, URL changes)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only update if meaningful changes occurred
  if (changeInfo.title || changeInfo.favIconUrl || changeInfo.url) {
    const windowMRU = mruCache[tab.windowId] || await getWindowMRU(tab.windowId);
    const existingTab = windowMRU.tabs.find(t => t.tabId === tabId);
    
    if (existingTab) {
      // Update tab info in MRU
      existingTab.title = tab.title || existingTab.title;
      existingTab.url = tab.url || existingTab.url;
      existingTab.favIconUrl = tab.favIconUrl || existingTab.favIconUrl;
      
      mruCache[tab.windowId] = windowMRU;
      await saveWindowMRU(tab.windowId, windowMRU);
    }
  }
});

// Clean up when window is closed
chrome.windows.onRemoved.addListener(async (windowId) => {
  delete mruCache[windowId];
  await clearWindowMRU(windowId);
});

// Update MRU list when a tab is activated
async function updateMRU(windowId, tab) {
  const settings = await getSettings();
  const windowMRU = mruCache[windowId] || await getWindowMRU(windowId);
  
  // Remove tab if it already exists in MRU
  windowMRU.tabs = windowMRU.tabs.filter(t => t.tabId !== tab.id);
  
  // Add tab to front of MRU list
  windowMRU.tabs.unshift({
    tabId: tab.id,
    title: tab.title || 'Loading...',
    url: tab.url || '',
    favIconUrl: tab.favIconUrl || '',
    timestamp: Date.now(),
  });
  
  // Limit MRU list size to maxTabs setting
  if (windowMRU.tabs.length > settings.maxTabs) {
    windowMRU.tabs = windowMRU.tabs.slice(0, settings.maxTabs);
  }
  
  // Update cache and storage
  mruCache[windowId] = windowMRU;
  await saveWindowMRU(windowId, windowMRU);
}

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_CYCLING') {
    handleStartCycling(sender.tab).then(sendResponse);
    return true; // Keep channel open for async response
  } else if (message.type === 'CYCLE_NEXT') {
    handleCycleNext(sender.tab, message.reverse).then(sendResponse);
    return true;
  } else if (message.type === 'COMMIT_SWITCH') {
    handleCommitSwitch(sender.tab).then(sendResponse);
    return true;
  } else if (message.type === 'CANCEL_CYCLING') {
    handleCancelCycling(sender.tab).then(sendResponse);
    return true;
  }
});

// Start cycling through tabs
async function handleStartCycling(tab) {
  const windowMRU = mruCache[tab.windowId] || await getWindowMRU(tab.windowId);
  
  // Don't show picker if less than 2 tabs
  if (windowMRU.tabs.length < 2) {
    return { success: false, reason: 'not_enough_tabs' };
  }
  
  // Mark picker as active and start at index 1 (next most recent)
  windowMRU.isPickerActive = true;
  windowMRU.currentIndex = 1;
  
  mruCache[tab.windowId] = windowMRU;
  await saveWindowMRU(tab.windowId, windowMRU);
  
  return {
    success: true,
    tabs: windowMRU.tabs,
    currentIndex: windowMRU.currentIndex,
  };
}

// Cycle to next tab
async function handleCycleNext(tab, reverse = false) {
  const windowMRU = mruCache[tab.windowId] || await getWindowMRU(tab.windowId);
  
  if (!windowMRU.isPickerActive) {
    return { success: false, reason: 'picker_not_active' };
  }
  
  // Update index (cycle forward or backward)
  if (reverse) {
    windowMRU.currentIndex--;
    if (windowMRU.currentIndex < 0) {
      windowMRU.currentIndex = windowMRU.tabs.length - 1;
    }
  } else {
    windowMRU.currentIndex++;
    if (windowMRU.currentIndex >= windowMRU.tabs.length) {
      windowMRU.currentIndex = 0;
    }
  }
  
  mruCache[tab.windowId] = windowMRU;
  // Don't save to storage on every cycle (too frequent), just cache
  
  return {
    success: true,
    currentIndex: windowMRU.currentIndex,
  };
}

// Commit the tab switch
async function handleCommitSwitch(tab) {
  const windowMRU = mruCache[tab.windowId] || await getWindowMRU(tab.windowId);
  
  if (!windowMRU.isPickerActive) {
    return { success: false };
  }
  
  const selectedTab = windowMRU.tabs[windowMRU.currentIndex];
  
  // Mark picker as inactive
  windowMRU.isPickerActive = false;
  mruCache[tab.windowId] = windowMRU;
  await saveWindowMRU(tab.windowId, windowMRU);
  
  // Switch to the selected tab
  if (selectedTab) {
    try {
      await chrome.tabs.update(selectedTab.tabId, { active: true });
      return { success: true };
    } catch (error) {
      // Tab might have been closed
      console.error('Error switching to tab:', error);
      return { success: false, reason: 'tab_not_found' };
    }
  }
  
  return { success: false };
}

// Cancel cycling without switching
async function handleCancelCycling(tab) {
  const windowMRU = mruCache[tab.windowId] || await getWindowMRU(tab.windowId);
  
  windowMRU.isPickerActive = false;
  windowMRU.currentIndex = 0;
  
  mruCache[tab.windowId] = windowMRU;
  await saveWindowMRU(tab.windowId, windowMRU);
  
  return { success: true };
}
