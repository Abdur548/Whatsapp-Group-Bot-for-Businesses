// main.js - Electron Main Process for WhatsApp Bot
// -----------------------------------------------
// This file creates the Electron window, handles IPC from the renderer (UI),
// and manages the lifecycle of the WhatsApp bot instance.

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { startBotInstance } = require('./bot');

let win;
let botInstance;

// Create the main application window
function createWindow() {
    win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });
    win.loadFile('index.html');
    // Open DevTools in development
    if (!app.isPackaged) {
        win.webContents.openDevTools();
    }
}

// Send status updates to renderer
function updateStatus(status) {
    if (win) {
        win.webContents.send('bot-status', status);
    }
}

// Send log messages to renderer
function log(message) {
    if (win) {
        win.webContents.send('bot-log', message);
    }
}

// App ready: create window
app.whenReady().then(() => {
    createWindow();
});

// IPC: Start the bot with provided group/admin/message
ipcMain.handle('bot:start', async (_, { groupName, adminContact, responseMessage }) => {
    updateStatus('Starting...');
    try {
        if (!botInstance) {
            botInstance = startBotInstance(updateStatus, log, groupName, adminContact, responseMessage);
            log(`Starting bot with response message: "${responseMessage}"`);
        }
        return true;
    } catch (error) {
        log(`Error starting bot: ${error.message}`);
        updateStatus('Error: ' + error.message);
        throw error;
    }
});

// IPC: Pause the bot
ipcMain.handle('bot:pause', () => {
    if (botInstance) {
        botInstance.pause();
    }
    return true;
});

// IPC: Resume the bot
ipcMain.handle('bot:resume', () => {
    if (botInstance) {
        botInstance.resume();
    }
    return true;
});

// Quit app when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Re-create window on macOS when dock icon is clicked
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});