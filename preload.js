// preload.js - Electron Preload Script
// ------------------------------------
// Exposes safe APIs to the renderer for IPC communication with the main process.

const { contextBridge, ipcRenderer } = require('electron');

// Store callbacks for cleanup
const callbacks = {
    status: null,
    log: null
};

contextBridge.exposeInMainWorld('electronAPI', {
    // Start the bot with group/admin/message
    startBot: (groupName, adminContact, responseMessage) => 
        ipcRenderer.invoke('bot:start', { groupName, adminContact, responseMessage }),
    // Pause the bot
    pauseBot: () => ipcRenderer.invoke('bot:pause'),
    // Resume the bot
    resumeBot: () => ipcRenderer.invoke('bot:resume'),
    // Listen for status updates from main process
    onStatusUpdate: (callback) => {
        // Remove previous listener if exists
        if (callbacks.status) {
            ipcRenderer.removeListener('bot-status', callbacks.status);
        }
        callbacks.status = (_, status) => callback(status);
        ipcRenderer.on('bot-status', callbacks.status);
    },
    // Listen for log updates from main process
    onLogUpdate: (callback) => {
        // Remove previous listener if exists
        if (callbacks.log) {
            ipcRenderer.removeListener('bot-log', callbacks.log);
        }
        callbacks.log = (_, message) => callback(message);
        ipcRenderer.on('bot-log', callbacks.log);
    }
});