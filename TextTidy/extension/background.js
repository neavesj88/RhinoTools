// Toolbar icon opens the compact 100px pop-down (popup.html).
// Right-click the icon for "Open in side panel" or "Open as narrow window".
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(console.error);
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'tt-window', title: 'Open as narrow window', contexts: ['action'] });
    chrome.contextMenus.create({ id: 'tt-panel', title: 'Open in side panel', contexts: ['action'] });
  });
});
let winId = null;
chrome.windows.onRemoved.addListener(id => { if (id === winId) winId = null; });
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'tt-panel' && tab) chrome.sidePanel.open({ windowId: tab.windowId });
  if (info.menuItemId === 'tt-window') {
    if (winId !== null) return chrome.windows.update(winId, { focused: true });
    chrome.windows.create({ url: 'tidy.html', type: 'popup', width: 420, height: 600 }, w => { winId = w.id; });
  }
});
