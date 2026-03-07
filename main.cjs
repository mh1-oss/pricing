const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let db;

function initDB() {
    const dbPath = path.join(app.getPath('userData'), 'invoices.db');
    db = new sqlite3.Database(dbPath, (err) => {
        if (err) console.error('Database opening error: ', err);
    });
    db.run(`CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        data TEXT
    )`);
}

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    // Remove default menu for cleaner look
    mainWindow.setMenuBarVisibility(false);

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
    } else {
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
    }
}

app.whenReady().then(() => {
    initDB();
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

// IPC Database Handlers
ipcMain.handle('db-get-invoices', async () => {
    return new Promise((resolve, reject) => {
        db.all("SELECT data FROM invoices", (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => JSON.parse(r.data)));
        });
    });
});

ipcMain.handle('db-save-invoice', async (event, invoice) => {
    return new Promise((resolve, reject) => {
        const stmt = db.prepare("INSERT OR REPLACE INTO invoices (id, data) VALUES (?, ?)");
        stmt.run(invoice.id, JSON.stringify(invoice), function (err) {
            if (err) reject(err);
            else resolve(true);
        });
        stmt.finalize();
    });
});

ipcMain.handle('db-delete-invoice', async (event, id) => {
    return new Promise((resolve, reject) => {
        const stmt = db.prepare("DELETE FROM invoices WHERE id = ?");
        stmt.run(id, function (err) {
            if (err) reject(err);
            else resolve(true);
        });
        stmt.finalize();
    });
});

// Print Handler to bypass Chrome Print Preview Issue
ipcMain.handle('print-window', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    win.webContents.print({ silent: false, printBackground: true });
    return true;
});
