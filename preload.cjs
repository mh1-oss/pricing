const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    platform: process.platform,
    getInvoices: () => ipcRenderer.invoke('db-get-invoices'),
    saveInvoice: (invoice) => ipcRenderer.invoke('db-save-invoice', invoice),
    deleteInvoice: (id) => ipcRenderer.invoke('db-delete-invoice', id),
    printWindow: () => ipcRenderer.invoke('print-window')
});
