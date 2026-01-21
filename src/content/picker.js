// Content script for visual tab picker
(function() {
  'use strict';

  // State
  let pickerElement = null;
  let isPickerVisible = false;
  let currentTabs = [];
  let currentIndex = 0;
  let isCtrlPressed = false;
  let isCycling = false;

  // Key codes
  const CTRL_KEY = 'Control';
  const TILDE_KEY = '`'; // ~ key (unshifted)
  const SHIFT_KEY = 'Shift';

  // Initialize
  function init() {
    createPickerElement();
    setupKeyboardListeners();
    setupMessageListener();
  }

  // Create picker DOM element
  function createPickerElement() {
    if (pickerElement) return;

    pickerElement = document.createElement('div');
    pickerElement.id = 'mru-tab-picker';
    pickerElement.className = 'mru-picker-hidden';
    pickerElement.setAttribute('role', 'dialog');
    pickerElement.setAttribute('aria-label', 'Recent tabs picker');
    
    document.documentElement.appendChild(pickerElement);
  }

  // Setup keyboard event listeners
  function setupKeyboardListeners() {
    // Listen for Ctrl+~ to start cycling
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('keyup', handleKeyUp, true);
  }

  // Handle keydown events
  function handleKeyDown(event) {
    // Track Ctrl key state
    if (event.key === CTRL_KEY) {
      isCtrlPressed = true;
    }

    // Start cycling on Ctrl+~ or continue cycling
    if (isCtrlPressed && event.key === TILDE_KEY) {
      event.preventDefault();
      event.stopPropagation();

      const isReverse = event.shiftKey;

      if (!isCycling) {
        // Start cycling
        startCycling();
      } else {
        // Continue cycling (next/previous)
        cycleNext(isReverse);
      }
    }

    // Cancel on Escape
    if (event.key === 'Escape' && isCycling) {
      event.preventDefault();
      cancelCycling();
    }
  }

  // Handle keyup events
  function handleKeyUp(event) {
    // Commit selection when Ctrl is released
    if (event.key === CTRL_KEY) {
      isCtrlPressed = false;
      
      if (isCycling) {
        commitSwitch();
      }
    }
  }

  // Setup message listener for background script
  function setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'TAB_REMOVED') {
        handleTabRemoved(message.tabId);
      }
    });
  }

  // Start cycling through tabs
  async function startCycling() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'START_CYCLING' });
      
      if (response.success) {
        isCycling = true;
        currentTabs = response.tabs;
        currentIndex = response.currentIndex;
        showPicker();
      } else if (response.reason === 'not_enough_tabs') {
        // Show brief message that there aren't enough tabs
        showBriefMessage('Not enough tabs to switch');
      }
    } catch (error) {
      console.error('Error starting cycling:', error);
    }
  }

  // Cycle to next/previous tab
  async function cycleNext(reverse = false) {
    try {
      const response = await chrome.runtime.sendMessage({ 
        type: 'CYCLE_NEXT',
        reverse 
      });
      
      if (response.success) {
        currentIndex = response.currentIndex;
        updatePicker();
      }
    } catch (error) {
      console.error('Error cycling:', error);
    }
  }

  // Commit the tab switch
  async function commitSwitch() {
    try {
      await chrome.runtime.sendMessage({ type: 'COMMIT_SWITCH' });
      hidePicker();
      isCycling = false;
    } catch (error) {
      console.error('Error committing switch:', error);
      hidePicker();
      isCycling = false;
    }
  }

  // Cancel cycling
  async function cancelCycling() {
    try {
      await chrome.runtime.sendMessage({ type: 'CANCEL_CYCLING' });
      hidePicker();
      isCycling = false;
    } catch (error) {
      console.error('Error canceling:', error);
      hidePicker();
      isCycling = false;
    }
  }

  // Handle tab removed during cycling
  function handleTabRemoved(tabId) {
    if (!isCycling) return;

    // Remove tab from current list
    const removedIndex = currentTabs.findIndex(t => t.tabId === tabId);
    if (removedIndex >= 0) {
      currentTabs.splice(removedIndex, 1);
      
      // Adjust current index if needed
      if (currentIndex >= currentTabs.length) {
        currentIndex = currentTabs.length - 1;
      }
      
      // Update picker or hide if no tabs left
      if (currentTabs.length < 2) {
        cancelCycling();
      } else {
        updatePicker();
      }
    }
  }

  // Show the picker
  function showPicker() {
    if (!pickerElement) return;

    renderPicker();
    pickerElement.classList.remove('mru-picker-hidden');
    pickerElement.classList.add('mru-picker-visible');
    isPickerVisible = true;
  }

  // Hide the picker
  function hidePicker() {
    if (!pickerElement) return;

    pickerElement.classList.remove('mru-picker-visible');
    pickerElement.classList.add('mru-picker-hidden');
    isPickerVisible = false;
  }

  // Render picker content
  function renderPicker() {
    if (!pickerElement) return;

    const html = `
      <div class="mru-picker-container">
        <div class="mru-picker-list">
          ${currentTabs.map((tab, index) => `
            <div class="mru-picker-item ${index === currentIndex ? 'mru-picker-item-selected' : ''}" 
                 data-index="${index}">
              <img src="${escapeFavicon(tab.favIconUrl)}" 
                   class="mru-picker-favicon" 
                   alt=""
                   onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><rect width=%2216%22 height=%2216%22 fill=%22%23ddd%22/></svg>'">
              <div class="mru-picker-info">
                <div class="mru-picker-title">${escapeHtml(tab.title || 'Untitled')}</div>
                <div class="mru-picker-url">${escapeHtml(truncateUrl(tab.url))}</div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="mru-picker-footer">
          <span class="mru-picker-position">${currentIndex + 1} of ${currentTabs.length}</span>
          <span class="mru-picker-hint">Release Ctrl to switch</span>
        </div>
      </div>
    `;

    pickerElement.innerHTML = html;
  }

  // Update picker (e.g., highlight changes)
  function updatePicker() {
    if (!isPickerVisible) return;

    // Update selected item
    const items = pickerElement.querySelectorAll('.mru-picker-item');
    items.forEach((item, index) => {
      if (index === currentIndex) {
        item.classList.add('mru-picker-item-selected');
      } else {
        item.classList.remove('mru-picker-item-selected');
      }
    });

    // Update footer
    const positionSpan = pickerElement.querySelector('.mru-picker-position');
    if (positionSpan) {
      positionSpan.textContent = `${currentIndex + 1} of ${currentTabs.length}`;
    }

    // Scroll selected item into view
    const selectedItem = items[currentIndex];
    if (selectedItem) {
      selectedItem.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  // Show brief message (for "not enough tabs" etc.)
  function showBriefMessage(message) {
    const messageEl = document.createElement('div');
    messageEl.className = 'mru-picker-message';
    messageEl.textContent = message;
    document.documentElement.appendChild(messageEl);

    setTimeout(() => {
      messageEl.classList.add('mru-picker-message-fade');
      setTimeout(() => messageEl.remove(), 300);
    }, 1500);
  }

  // Utility: Escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Utility: Escape favicon URL
  function escapeFavicon(url) {
    if (!url || url === '') {
      return 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22><rect width=%2216%22 height=%2216%22 fill=%22%23ddd%22/></svg>';
    }
    return url;
  }

  // Utility: Truncate URL for display
  function truncateUrl(url) {
    if (!url) return '';
    try {
      const urlObj = new URL(url);
      const domain = urlObj.hostname;
      const path = urlObj.pathname + urlObj.search;
      
      if (path.length > 40) {
        return domain + path.substring(0, 37) + '...';
      }
      return domain + path;
    } catch {
      // If URL parsing fails, just truncate the string
      if (url.length > 50) {
        return url.substring(0, 47) + '...';
      }
      return url;
    }
  }

  // Handle window blur (user switches to another app)
  window.addEventListener('blur', () => {
    if (isCycling) {
      // Commit current selection when window loses focus
      commitSwitch();
    }
  });

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
