// Main process for the Trivia desktop app (AppImage).
// Starts the bundled server in dist/index.js and opens the UI in an Electron window.
const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const isDev = process.env.NODE_ENV === "development";
const port = Number(process.env.TRIVIA_DESKTOP_PORT || 3789);
const PRODUCTION_TRIVIA_URL = "https://trivia.kodoo.online";
const embedLocalServer = process.env.TRIVIA_EMBED_SERVER === "1";
const externalUrl =
  process.env.TRIVIA_SERVER_URL ||
  (!embedLocalServer && (app.isPackaged || !isDev) ? PRODUCTION_TRIVIA_URL : "");
let serverProcess = null;

function waitForServer(url, child = null, attempts = 80) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const succeed = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    if (child) {
      child.once("error", (error) => fail(new Error(`Falha ao iniciar o servidor Trivia: ${error.message}`)));
      child.once("exit", (code) => fail(new Error(`O servidor Trivia encerrou antes de responder (código ${code}).`)));
    }

    const check = (remaining) => {
      if (settled) return;
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) succeed();
        else retry(remaining);
      });
      request.on("error", () => retry(remaining));
      request.setTimeout(1000, () => request.destroy());
    };
    const retry = (remaining) => {
      if (settled) return;
      if (remaining <= 0) fail(new Error(`O servidor Trivia não respondeu em ${url}`));
      else setTimeout(() => check(remaining - 1), 250);
    };
    check(attempts);
  });
}

function startServer() {
  if (externalUrl) return Promise.resolve(externalUrl.replace(/\/$/, "") + "/");

  const script = path.join(__dirname, "..", "dist", "index.js");
  serverProcess = spawn(process.execPath, [script], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(port),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverProcess.stdout.on("data", (chunk) => process.stdout.write(`[trivia-server] ${chunk}`));
  serverProcess.stderr.on("data", (chunk) => process.stderr.write(`[trivia-server] ${chunk}`));
  return waitForServer(`http://127.0.0.1:${port}/`, serverProcess).then(() => `http://127.0.0.1:${port}/`);
}

let mainWindow = null;

async function createWindow() {
  const url = await startServer();
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: "Trivia",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        shell.openExternal(targetUrl);
      }
    } catch {
      // Ignora URLs inválidas
    }
    return { action: "deny" };
  });
  await mainWindow.loadURL(url);
  if (isDev) mainWindow.webContents.openDevTools({ mode: "detach" });
}

app.whenReady().then(createWindow).catch((error) => {
  console.error(error);
  dialog.showErrorBox("Trivia", String(error && error.message ? error.message : error));
  app.quit();
});

app.on("window-all-closed", () => app.quit());

app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill("SIGTERM");
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow().catch(console.error);
  }
});
