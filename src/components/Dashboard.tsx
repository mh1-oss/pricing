import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, DollarSign, Package, ShieldCheck, MapPin, Trash2, Printer } from 'lucide-react';
import { getDashboardStats, deleteInvoice, updateInvoiceStatus, printInvoiceNative, type StoredInvoice } from '../lib/storage';
import { InvoicePreview } from './InvoicePreview';
import type { GeneratedInvoice } from '../lib/pricingEngine';

interface DashboardProps {
    onSwitchToInvoice: (clientName?: string, draftId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSwitchToInvoice }) => {
    const [dashboardData, setDashboardData] = useState<{
        totalSalesIQD: number;
        uniqueClients: number;
        completedProjects: number;
        growthRate: string;
        recentInvoices: StoredInvoice[];
    } | null>(null);

    const [selectedClientFilter, setSelectedClientFilter] = useState<string | null>(null);
    const [printInvoiceData, setPrintInvoiceData] = useState<GeneratedInvoice | null>(null);
    const printRef = React.useRef<HTMLDivElement>(null);

    const loadData = async () => {
        setDashboardData(await getDashboardStats());
    };

    useEffect(() => {
        loadData();
        // Optional: listen to local storage changes across tabs
        window.addEventListener('storage', loadData);
        return () => window.removeEventListener('storage', loadData);
    }, []);

    const handleDelete = async (id: string) => {
        if (window.confirm('هل أنت متأكد من حذف هذه الفاتورة أو المسودة؟')) {
            await deleteInvoice(id);
            await loadData();
        }
    };

    const handleStatusChange = async (id: string, newStatus: StoredInvoice['status']) => {
        await updateInvoiceStatus(id, newStatus);
        await loadData();
    };

    const handlePrintInvoice = (inv: StoredInvoice) => {
        // Reconstruct GeneratedInvoice from StoredInvoice
        const reconstructed: GeneratedInvoice = {
            referenceNumber: inv.id,
            customerName: inv.clientName,
            detectedStack: 'نسخة مؤرشفة',
            tierInfo: inv.type === 'preliminary' ? 'مسودة مبدئية' : 'فاتورة رسمية',
            repoComplexityMetric: 1.0,
            items: inv.items || [{
                serviceName: inv.projectType,
                technicalWeight: 'مؤرشف',
                priceIQD: inv.amountIQD,
                priceUSD: inv.amountUSD
            }],
            subTotalIQD: inv.items ? inv.items.reduce((acc, curr) => acc + curr.priceIQD, 0) : inv.amountIQD,
            subTotalUSD: inv.items ? inv.items.reduce((acc, curr) => acc + curr.priceUSD, 0) : inv.amountUSD,
            discountAmountIQD: 0,
            discountAmountUSD: 0,
            totalIQD: inv.amountIQD,
            totalUSD: inv.amountUSD,
            marketJustification: 'تمت الطباعة من الأرشيف.'
        };
        setPrintInvoiceData(reconstructed);

        // Wait for state to render the hidden preview, then print
        setTimeout(async () => {
            await printInvoiceNative();
            // Clear after printing dialog is closed by user (setTimeout works around blocking)
            setTimeout(() => setPrintInvoiceData(null), 1000);
        }, 300);
    };

    if (!dashboardData) return null;

    const stats = [
        { label: 'إجمالي المبيعات', value: `${dashboardData.totalSalesIQD.toLocaleString()} د.ع`, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
        { label: 'الزبائن النشطين', value: dashboardData.uniqueClients.toString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
        { label: 'المشاريع المنجزة', value: dashboardData.completedProjects.toString(), icon: Package, color: 'text-purple-600', bg: 'bg-purple-100' },
        { label: 'معدل النمو', value: dashboardData.growthRate, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-100' },
    ];



    return (
        <div className="space-y-6 animate-in fade-in duration-500 relative">

            {/* Hidden Print Container */}
            {printInvoiceData && (
                <div className="hidden print:block absolute inset-0 bg-white z-[9999] p-0 m-0 w-full min-h-screen top-0 left-0">
                    <InvoicePreview invoice={printInvoiceData} invoiceRef={printRef} />
                </div>
            )}

            {/* Header section (hidden during print) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 print:hidden">
                <div>
                    <h1 className="text-2xl font-black text-slate-800 tracking-tight">لوحة الإدارة والمبيعات</h1>
                    <p className="text-slate-500 mt-1">نظرة عامة على أداء نظام التسعير والفواتير المصدرة.</p>
                </div>
                <div className="flex gap-3">
                    <button className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors">
                        تصدير التقرير
                    </button>
                    <button className="px-4 py-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-500/30 transition-all text-sm flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                        متصل بالنظام
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 print:hidden">
                {stats.map((stat, i) => (
                    <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow cursor-default">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${stat.bg}`}>
                            <stat.icon className={`w-7 h-7 ${stat.color}`} />
                        </div>
                        <div>
                            <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                            <p className="text-2xl font-black text-slate-800">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">

                {/* Tables / Lists */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                        <h2 className="text-lg font-bold text-slate-800">
                            {selectedClientFilter ? `فواتير الزبون: ${selectedClientFilter}` : 'أحدث الفواتير (Preliminary & Final)'}
                        </h2>
                        {selectedClientFilter ? (
                            <button
                                onClick={() => setSelectedClientFilter(null)}
                                className="text-xs font-bold text-red-500 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
                            >
                                إلغاء الفلتر &times;
                            </button>
                        ) : (
                            <button className="text-sm font-bold text-primary-600 hover:text-primary-700">عرض الكل</button>
                        )}
                    </div>
                    <div className="overflow-x-auto flex-1 p-0">
                        <table className="w-full text-right text-sm">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 font-bold">رقم الفاتورة</th>
                                    <th className="px-6 py-4 font-bold">اسم الزبون / الشركة</th>
                                    <th className="px-6 py-4 font-bold">النوع</th>
                                    <th className="px-6 py-4 font-bold">التاريخ</th>
                                    <th className="px-6 py-4 font-bold">المبلغ المقدر</th>
                                    <th className="px-6 py-4 font-bold">الحالة</th>
                                    <th className="px-6 py-4 font-bold text-left">إجراء</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {dashboardData.recentInvoices.filter(inv => !selectedClientFilter || inv.clientName === selectedClientFilter).length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center py-8 text-slate-500">
                                            {selectedClientFilter ? 'لا توجد فواتير لهذا الزبون.' : 'لا توجد مسودات أو فواتير محفوظة بعد.'}
                                        </td>
                                    </tr>
                                ) : dashboardData.recentInvoices.filter(inv => !selectedClientFilter || inv.clientName === selectedClientFilter).map((inv) => (
                                    <tr key={inv.id} className={`hover:bg-slate-50/50 transition-colors ${inv.type === 'preliminary' ? 'bg-amber-50/30' : ''}`}>
                                        <td className="px-6 py-4 font-mono font-medium text-slate-900 border-r-2 border-transparent transition-all hover:border-r-primary-500">
                                            {inv.id}
                                            {inv.type === 'preliminary' && <span className="ml-2 text-xs bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full">مبدئية</span>}
                                        </td>
                                        <td className="px-6 py-4 font-bold text-slate-700">{inv.clientName}</td>
                                        <td className="px-6 py-4 text-slate-500">{inv.projectType}</td>
                                        <td className="px-6 py-4 text-slate-500">{inv.date}</td>
                                        <td className="px-6 py-4 font-bold text-slate-900">{inv.amountIQD.toLocaleString()} د.ع</td>
                                        <td className="px-6 py-4">
                                            <select
                                                value={inv.status}
                                                onChange={(e) => handleStatusChange(inv.id, e.target.value as any)}
                                                className={`px-3 py-1 text-xs font-bold rounded-full outline-none cursor-pointer border ${inv.status === 'مدفوعة' ? 'bg-green-100 text-green-700 border-green-200' :
                                                    inv.status === 'ملغاة' ? 'bg-red-100 text-red-700 border-red-200' :
                                                        inv.status === 'مسودة' ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-amber-100 text-amber-700 border-amber-200'
                                                    }`}
                                            >
                                                <option value="بانتظار الدفع">بانتظار الدفع</option>
                                                <option value="مدفوعة">مدفوعة</option>
                                                <option value="ملغاة">ملغاة</option>
                                                <option value="مسودة">مسودة (مبدئية)</option>
                                            </select>
                                        </td>
                                        <td className="px-6 py-4 text-left flex items-center gap-2">
                                            {inv.type === 'preliminary' && (
                                                <button onClick={() => {
                                                    console.log("Switching to invoice with draft ID:", inv.id);
                                                    onSwitchToInvoice(inv.clientName !== 'زبون (مسودة)' ? inv.clientName : undefined, inv.id)
                                                }} className="text-primary-600 hover:bg-primary-50 p-1.5 rounded-lg transition-colors font-bold text-xs" title="إكمال الفاتورة">
                                                    إكمال &rarr;
                                                </button>
                                            )}
                                            <button onClick={() => handlePrintInvoice(inv)} className="text-slate-500 hover:bg-slate-100 p-1.5 rounded-lg transition-colors" title="طباعة الوصل">
                                                <Printer className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(inv.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors" title="حذف الفاتورة">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Side widgets */}
                <div className="space-y-6">
                    {/* Security & System Info */}
                    <div className="bg-slate-900 rounded-2xl shadow-sm text-slate-300 overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-600/20 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                        <div className="p-6 relative z-10">
                            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-green-400" />
                                حالة النظام
                            </h3>
                            <ul className="space-y-3 text-sm">
                                <li className="flex justify-between items-center">
                                    <span className="text-slate-400">الإصدار</span>
                                    <span className="font-mono text-white">v2026.1 (Stable)</span>
                                </li>
                                <li className="flex justify-between items-center">
                                    <span className="text-slate-400">اخر تحديث</span>
                                    <span className="font-mono text-white">قبل 12 دقيقة</span>
                                </li>
                                <li className="flex justify-between items-center">
                                    <span className="text-slate-400">ربط GitHub API</span>
                                    <span className="text-green-400 font-bold">&#10003; متصل</span>
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Quick Access Customers */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <h3 className="font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
                            <Users className="w-5 h-5 text-primary-500" />
                            أبرز الزبائن
                        </h3>
                        <div className="space-y-4">
                            {dashboardData.recentInvoices.length === 0 ? (
                                <p className="text-sm text-slate-500 text-center py-4">لا يوجد زبائن حالياً</p>
                            ) : Array.from(new Set(dashboardData.recentInvoices.filter(i => i.clientName).map(i => i.clientName.trim()))).slice(0, 5).map((client, idx) => (
                                <div
                                    key={idx}
                                    className={`flex items-center gap-3 cursor-pointer p-2 rounded-xl transition-colors ${selectedClientFilter === client ? 'bg-primary-50 ring-1 ring-primary-200' : 'hover:bg-slate-50'}`}
                                    onClick={() => setSelectedClientFilter(client)}
                                >
                                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200">
                                        <span className="font-bold text-slate-600">{client.substring(0, 1) || '?'}</span>
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-800 text-sm">{client}</p>
                                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                            <MapPin className="w-3 h-3" /> زبون محلي
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button className="w-full mt-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-bold text-slate-700 transition-colors">
                            إدارة جميع الزبائن
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};
