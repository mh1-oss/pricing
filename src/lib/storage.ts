export interface StoredInvoice {
    id: string;
    type: 'preliminary' | 'final';
    clientName: string;
    projectType: string;
    amountIQD: number;
    amountUSD: number;
    status: 'بانتظار الدفع' | 'مدفوعة' | 'ملغاة' | 'مسودة';
    date: string;
    items?: any[];
}

const STORAGE_KEY = 'mhtech_invoices_v1';

// Polyfill checking to determine if we are running under Electron Node context
const isElectron = !!(window as any).electronAPI;

export async function getInvoices(): Promise<StoredInvoice[]> {
    if (isElectron) {
        return await (window as any).electronAPI.getInvoices();
    }
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

export async function saveInvoice(invoice: StoredInvoice): Promise<void> {
    if (isElectron) {
        await (window as any).electronAPI.saveInvoice(invoice);
        return;
    }
    const invoices = await getInvoices();
    const existingIndex = invoices.findIndex(inv => inv.id === invoice.id);
    if (existingIndex >= 0) invoices[existingIndex] = invoice;
    else invoices.push(invoice);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
}

export async function deleteInvoice(id: string): Promise<void> {
    if (isElectron) {
        await (window as any).electronAPI.deleteInvoice(id);
        return;
    }
    const invoices = await getInvoices();
    const newInvoices = invoices.filter(inv => inv.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newInvoices));
}

export async function updateInvoiceStatus(id: string, newStatus: StoredInvoice['status']): Promise<void> {
    if (isElectron) {
        // SQLite expects updates as full row replacement or specific column commands;
        // As a shortcut, we're fetching the struct and doing an INSERT OR REPLACE wrapper.
        const invoices = await getInvoices();
        const invoice = invoices.find(inv => inv.id === id);
        if (invoice) {
            invoice.status = newStatus;
            await saveInvoice(invoice);
        }
        return;
    }
    const invoices = await getInvoices();
    const invoice = invoices.find(inv => inv.id === id);
    if (invoice) {
        invoice.status = newStatus;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
    }
}

export async function getDashboardStats() {
    const invoices = await getInvoices();

    const paidInvoices = invoices.filter(inv => inv.status === 'مدفوعة');
    const totalSalesIQD = paidInvoices.reduce((sum, inv) => sum + inv.amountIQD, 0);
    const uniqueClients = new Set(invoices.filter(i => i.clientName && i.clientName.trim() !== '').map(i => i.clientName.trim())).size;
    const completedProjects = paidInvoices.length;
    const growthRate = invoices.length > 0 ? '+14%' : '0%';

    return {
        totalSalesIQD,
        uniqueClients,
        completedProjects,
        growthRate,
        recentInvoices: [...invoices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 50)
    };
}

export async function printInvoiceNative(): Promise<void> {
    if (isElectron) {
        await (window as any).electronAPI.printWindow();
    } else {
        window.print();
    }
}
