# WhatsApp Group Bot (Electron)

A robust, minimal WhatsApp group bot with a Graphical User Interface, built using Electron and [whatsapp-web.js](https://github.com/pedroslopez/whatsapp-web.js). 
It actively monitors a designated WhatsApp group and automatically responds to messages containing specific UK postcodes.

## Features

- **Electron-based Desktop App**: A sleek and easy-to-use control panel.
- **Targeted Monitoring**: Monitors a specific WhatsApp group for messages triggered only by a specific admin.
- **Pattern Matching Auto-Replies**: Auto-replies with your custom configured message when valid postcodes are detected.
- **Real-Time Control**: Start, pause, and resume the bot directly from the UI.
- **Live Logs**: View status updates and bot activity logs in real-time.
- **Production Ready**: Fully packaged and configurable via `electron-builder`.

---

## 🛠 Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/en/) (v16 or higher recommended).
- Google Chrome or Microsoft Edge installed (required for Puppeteer to run WhatsApp Web).

### 1. Clone & Install
Clone the repository and install all required dependencies:
```bash
npm install
```

### 2. Development Mode
To start the application in development mode:
```bash
npm start
```
*Note: Make sure to start the app via your terminal/command prompt. You will need the terminal visible to authenticate the bot.*

---

## 🔐 Authentication (Crucial Step)

The bot utilizes WhatsApp Web under the hood. To authenticate the system:

1. Launch the application from your terminal (`npm start`).
2. In the UI, enter your **Group Name**, **Admin Contact**, and **Response Message**, then click **Start Bot**.
3. **Check your terminal/console window**. A QR code will be generated and printed to the terminal.
4. Open WhatsApp on your mobile device.
5. Go to **Settings > Linked Devices > Link a Device**.
6. **Scan the QR code** displayed in your terminal.
7. Once scanned, the bot will log `✅ Bot is connected` in the UI log panel, indicating the authentication is successful. 

> **Important**: The session is cached locally in `.wwebjs_auth`. You will only need to scan the QR code the very first time or if the session is manually revoked from your phone.

---

## 🚀 Usage Guide

1. **Target Group Name**: Enter the *exact* name of the WhatsApp group you want to monitor.
2. **Admin Contact Number**: Enter the WhatsApp number of the admin who triggers the bot (include the country code but omit any '+' or spaces, e.g., `447123456789`).
3. **Response Message**: The precise reply the bot will send when it detects a matching postcode from the admin.
4. Click **Start Bot** to initiate the Puppeteer instance and begin monitoring.
5. Use the **Pause** and **Resume** buttons during runtime to temporarily stop the bot from auto-replying without dropping the WhatsApp connection.

---

## 📦 Building for Production

To create a production-ready, distributable executable (e.g., `.exe` for Windows):

```bash
npm run dist
```

This uses `electron-builder` to package the app. The output will be located in the `dist/` directory.

> **Production Authentication Note**: When running the packaged `.exe` for the very first time, you must launch it from a Command Prompt or PowerShell window so you can see the terminal output to scan the QR code. After the first successful login, the session is saved, and you can double-click the `.exe` normally in the future.

---

## ⚙️ How It Works (Under the Hood)

- **`main.js`**: The Electron main process. It manages the application window, lifecycle, and IPC routing.
- **`bot.js`**: The core logic using `whatsapp-web.js`. It orchestrates the Puppeteer browser instance, handles QR generation, authentication caching, message listening, regex pattern matching, and auto-reply functionality.
- **`preload.js`**: A bridge script that safely exposes IPC APIs to the renderer process.
- **`index.html`**: The frontend UI for inputting bot parameters and viewing status/logs.

## 📝 Notes & Limitations

- The bot will deliberately **ignore** any messages sent *before* it was started or resumed. This prevents accidentally spamming replies to old messages upon startup.
- Only messages from the specified Admin in the target group are processed.
- The postcode detection uses Regex configured for UK postcodes. To customize this for other formats, modify the `postcodePatterns` variable in `bot.js`.

## License
ISC