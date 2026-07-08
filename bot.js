// bot.js - WhatsApp Group Bot Logic
// ----------------------------------
// This module provides the main logic for a WhatsApp group bot using whatsapp-web.js and Electron.
// It listens for messages in a specified group, checks for postcodes, and replies with a custom message.
//
// Usage: Imported and started by main.js (Electron main process)

process.env.DEBUG = 'puppeteer:*'; // Enable Puppeteer debug logs

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

let client, active = true;
let startTime;
let lastResumeTime;
let botResponseMessage;

// Attempts to find a Chrome/Edge executable for Puppeteer
function findChromeExecutable() {
  const possiblePaths = [
    // System Chrome
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    // User Chrome
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    // Edge as fallback (Chromium-based)
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  for (const chromePath of possiblePaths) {
    if (fs.existsSync(chromePath)) return chromePath;
  }
  return null;
}

/**
 * Starts the WhatsApp bot instance.
 * @param {Function} updateStatus - Callback to update UI status
 * @param {Function} log - Callback to log messages to UI
 * @param {string} groupName - Target group name
 * @param {string} adminContact - Admin's WhatsApp number (no @c.us)
 * @param {string} responseMessage - Message to send when postcode is detected
 * @returns {Object} Bot control API (pause, resume)
 */
function startBotInstance(updateStatus, log, groupName, adminContact, responseMessage) {
  const adminId = `${adminContact}@c.us`;
  const targetGroupName = groupName;
  botResponseMessage = responseMessage;
  startTime = Date.now();
  lastResumeTime = startTime;

  if (!botResponseMessage || botResponseMessage.trim() === '') {
    throw new Error('Response message cannot be empty');
  }

  // UK postcode patterns (customize as needed)
  const postcodePatterns = [
    'rg([1-9]|[1-3][0-9]|4[0-5])',
    'hp([1-9]|1[0-9]|2[0-7])',
    'wd([1-9]|1[0-9]|2[0-5])',
    'kt([1-9]|1[0-9]|2[0-4])',
    'sl([1-9])',
    'gu([1-9]|[1-4][0-9]|5[0-2])'
  ];
  const regex = new RegExp(`\\b(${postcodePatterns.join('|')})\\b`, 'i');

  // Puppeteer config for WhatsApp Web
  const puppeteerConfig = {
    headless: false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--window-size=1280,720',
      '--window-position=0,0'
    ],
    defaultViewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    timeout: 60000
  };

  // Use system Chrome if available
  const chromeExecutablePath = findChromeExecutable();
  if (chromeExecutablePath) {
    puppeteerConfig.executablePath = chromeExecutablePath;
    log(`Using system Chrome at: ${chromeExecutablePath}`);
  } else {
    log('⚠️ Could not find Chrome installation. Will try to use bundled Chromium.');
  }

  try {
    client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: puppeteerConfig
    });

    // Show QR code in terminal for authentication
    client.on('qr', qr => {
      log('Scan QR code in terminal:');
      qrcode.generate(qr, { small: true });
    });

    // On successful connection
    client.on('ready', async () => {
      log('✅ Bot is connected');
      startTime = Date.now();
      lastResumeTime = startTime;
      const startDate = new Date(startTime);
      log(`📅 Bot will only respond to messages sent after: ${startDate.toLocaleString()}.${startDate.getMilliseconds()}`);
      log(`💬 Response message set to: "${botResponseMessage}"`);

      try {
        const chats = await client.getChats();
        const group = chats.find(chat => chat.isGroup && chat.name === targetGroupName);
        if (!group) {
          log(`❌ Group "${targetGroupName}" not found`);
          updateStatus('Error: Group not found');
          return;
        }
        log(`📢 Monitoring group: ${group.name}`);
        const groupId = group.id._serialized;

        // Listen for new messages in the group
        client.on('message', async msg => {
          if (!active || msg.from !== groupId) return;
          const messageTime = msg.timestamp * 1000;
          if (messageTime < lastResumeTime) {
            // Ignore messages sent before last resume
            return;
          }
          const contact = await msg.getContact();
          if (contact.id._serialized !== adminId) return; // Only admin triggers
          const text = msg.body.trim().toLowerCase();
          if (regex.test(text)) {
            try {
              await msg.reply(botResponseMessage);
              log(`✅ Confirmed new message: "${text}"`);
              log(`📤 Sent response: "${botResponseMessage}"`);
              active = false;
              updateStatus('Paused');
            } catch (error) {
              log(`❌ Error sending response: ${error.message}`);
            }
          }
        });
        updateStatus('Active');
      } catch (error) {
        log(`❌ Error during initialization: ${error.message}`);
        updateStatus('Error: ' + error.message);
      }
    });

    client.on('disconnected', () => {
      log('❌ Bot disconnected');
      updateStatus('Disconnected');
    });

    client.on('auth_failure', () => {
      log('❌ Authentication failed');
      updateStatus('Error: Authentication failed');
    });

    client.initialize().catch(error => {
      log(`❌ Failed to initialize client: ${error.message}`);
      updateStatus('Error: Failed to initialize');
    });
  } catch (error) {
    log(`❌ Error creating client: ${error.message}`);
    updateStatus('Error: Failed to create client');
    throw error;
  }

  // Return pause/resume API for UI
  return {
    pause: () => {
      active = false;
      updateStatus('Paused');
      log('🔴 Bot paused by user.');
    },
    resume: () => {
      active = true;
      lastResumeTime = Date.now();
      const resumeDate = new Date(lastResumeTime);
      log(`🟢 Bot resumed at ${resumeDate.toLocaleString()}.${resumeDate.getMilliseconds()}`);
      updateStatus('Active');
    }
  };
}

module.exports = { startBotInstance };
