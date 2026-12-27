const { app, BrowserWindow, dialog, session, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { fork } = require("child_process");
const net = require("net");

const PORT = Number(process.env.FERANIX_PORT || 3000);
const URL = `http://127.0.0.1:${PORT}`;
let nextServer = null;

function loadLocalEnvironment() {
  const configDirectory = app.isPackaged
    ? app.getPath("userData")
    : path.join(__dirname, "..");

  for (const fileName of [".env.local", ".env"]) {
    const environmentFile = path.join(configDirectory, fileName);
    if (!fs.existsSync(environmentFile)) {
      continue;
    }

    const lines = fs.readFileSync(environmentFile, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]] !== undefined) {
        continue;
      }

      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  }
}

function waitForServer(timeoutMs = 30000) {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const check = () => {
      const socket = net.createConnection({ host: "127.0.0.1", port: PORT });

      socket.once("connect", () => {
        socket.end();
        resolve();
      });

      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - startedAt >= timeoutMs) {
          reject(new Error("O servidor local não ficou disponível."));
          return;
        }
        setTimeout(check, 250);
      });
    };

    check();
  });
}

function startNextServer() {
  if (!app.isPackaged) {
    return;
  }

  const standaloneDirectory = path.join(process.resourcesPath, "standalone");
  const serverFile = path.join(standaloneDirectory, "server.js");

  nextServer = fork(serverFile, [], {
    cwd: standaloneDirectory,
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      PORT: String(PORT),
      ELECTRON_RUN_AS_NODE: "1",
    },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
  });

  nextServer.on("exit", (code) => {
    if (code !== 0 && !app.isQuiting) {
      dialog.showErrorBox(
        "FERANIX - Erro local",
        "O servidor local foi encerrado inesperadamente.",
      );
    }
  });
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#101216",
    title: "FERANIX Dark Videos",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      session: session.fromPartition("persist:feranix"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  try {
    await waitForServer();
    await window.loadURL(URL);
  } catch (error) {
    dialog.showErrorBox("FERANIX - Não foi possível iniciar", error.message);
  }
}

app.on("before-quit", () => {
  app.isQuiting = true;
  if (nextServer) {
    nextServer.kill();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(async () => {
  loadLocalEnvironment();
  startNextServer();
  await createWindow();
});
