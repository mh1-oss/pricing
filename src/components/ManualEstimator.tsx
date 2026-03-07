import React, { useState, useRef } from 'react';
import { Plus, Trash2, Calculator, Save, Printer } from 'lucide-react';
import { saveInvoice, printInvoiceNative, type StoredInvoice } from '../lib/storage';
import { InvoicePreview } from './InvoicePreview';
import type { GeneratedInvoice } from '../lib/pricingEngine';

interface EstimationItem {
    id: string;
    name: string;
    expectedPrice: number;
    pages: number;
    frameworkMultiplier: number;
    frameworkName: string;
}

interface PresetService {
    id: string;
    label: string;
    basePrice: number;
    isCode: boolean;
}

const PRESET_SERVICES: PresetService[] = [
    { id: 'custom_ui', label: 'تصميم واجهات احترافي (UI/UX Custom)', basePrice: 350000, isCode: false },
    { id: 'template_ui', label: 'برمجة واجهات قوالب مبنية (Template)', basePrice: 75000, isCode: true },
    { id: 'dashboard', label: 'تطوير لوحة تحكم إدارية (Admin Dashboard)', basePrice: 400000, isCode: true },
    { id: 'static_site', label: 'تطوير موقع تعريفي (Static/Landing)', basePrice: 200000, isCode: true },
    { id: 'payment', label: 'ربط بوابات الدفع (Zain Cash / AsiaHawala)', basePrice: 150000, isCode: false },
    { id: 'hosting', label: 'إعداد وحجز استضافة ونطاق (.iq)', basePrice: 75000, isCode: false },
    { id: 'auth', label: 'نظام تسجيل دخول وصلاحيات معقد (Auth/Roles)', basePrice: 150000, isCode: true },
    { id: 'api_integration', label: 'ربط مع خدمات خارجية (API Integration)', basePrice: 150000, isCode: true },
    { id: 'custom', label: 'ميزة مخصصة (إدخال يدوي)', basePrice: 0, isCode: true }
];

interface ManualEstimatorProps {
    onSwitchToInvoice: (clientName?: string) => void;
}

const EXCHANGE_RATE = 1500;

export const ManualEstimator: React.FC<ManualEstimatorProps> = ({ onSwitchToInvoice }) => {
    const [customerName, setCustomerName] = useState('');
    const [items, setItems] = useState<EstimationItem[]>([]);
    const [selectedServiceId, setSelectedServiceId] = useState<string>('custom_ui');
    const [newItemName, setNewItemName] = useState('');
    const [newItemPrice, setNewItemPrice] = useState<number | ''>(PRESET_SERVICES[0].basePrice);
    const [newItemPages, setNewItemPages] = useState<number>(1);
    const [frameworkMultiplier, setFrameworkMultiplier] = useState<number>(1);
    const [discountPercentage, setDiscountPercentage] = useState<number>(0);
    const [isSaved, setIsSaved] = useState(false);
    const invoiceRef = useRef<HTMLDivElement>(null);

    const [draftId] = useState(`PRE-${Math.floor(Math.random() * 100000)}`);

    // Interactively calculate standard price suggestion
    React.useEffect(() => {
        const service = PRESET_SERVICES.find(s => s.id === selectedServiceId);
        if (service && service.id !== 'custom') {
            const base = service.basePrice;
            const pagesCost = Math.max(0, newItemPages - 1) * 25000;
            // Only apply framework multiplier to code-based modules
            const currentMultiplier = service.isCode ? frameworkMultiplier : 1;
            const calculatedPrice = (base + pagesCost) * currentMultiplier;
            setNewItemPrice(calculatedPrice);
        }
    }, [selectedServiceId, newItemPages, frameworkMultiplier]);

    const handleServiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const id = e.target.value;
        setSelectedServiceId(id);

        const service = PRESET_SERVICES.find(s => s.id === id);
        if (service && service.id !== 'custom') {
            setNewItemName(service.label);
            setNewItemPrice(service.basePrice);
        } else {
            setNewItemName('');
            setNewItemPrice('');
        }
        setNewItemPages(1);
        setFrameworkMultiplier(1);
    };

    const handleAddItem = (e: React.FormEvent) => {
        e.preventDefault();

        const finalName = selectedServiceId === 'custom' ? newItemName : (PRESET_SERVICES.find(s => s.id === selectedServiceId)?.label || newItemName);

        if (!finalName || newItemPrice === '') return;


        const service = PRESET_SERVICES.find(s => s.id === selectedServiceId);
        const isCodeStr = service?.isCode !== false; // custom defaults to true

        const currentMultiplier = isCodeStr ? frameworkMultiplier : 1;
        let frameworkName = 'بدون';
        if (currentMultiplier === 1.5) frameworkName = 'React.js';
        if (currentMultiplier === 2.5) frameworkName = 'Next.js';

        setItems([...items, {
            id: Date.now().toString(),
            name: finalName,
            expectedPrice: Number(newItemPrice),
            pages: newItemPages,
            frameworkMultiplier: currentMultiplier,
            frameworkName: frameworkName
        }]);

        setNewItemName('');
        // Keep price format matching the newly selected or custom resets
        setNewItemPrice('');
        setNewItemPages(1);
        setFrameworkMultiplier(1);
        setIsSaved(false);
    };

    const removeItem = (id: string) => {
        setItems(items.filter(item => item.id !== id));
    };

    const totalBase = items.reduce((sum, item) => sum + item.expectedPrice, 0);
    const discountAmountIQD = Math.round(totalBase * (discountPercentage / 100));
    const totalIQD = totalBase - discountAmountIQD;
    const totalUSD = Math.round(totalIQD / EXCHANGE_RATE);

    const handleSavePreliminary = async () => {
        if (items.length === 0) return;
        const stored: StoredInvoice = {
            id: draftId,
            type: 'preliminary',
            clientName: customerName || 'زبون (مسودة)',
            projectType: items.length > 0 ? items[0].name : 'مشروع مخصص',
            amountIQD: totalIQD,
            amountUSD: totalUSD,
            status: 'مسودة',
            date: new Date().toISOString().split('T')[0],
            items: items.map(item => ({
                serviceName: item.name,
                technicalWeight: `إطار عمل: ${item.frameworkName} | عدد الصفحات: ${item.pages}`,
                priceIQD: item.expectedPrice,
                priceUSD: Math.round(item.expectedPrice / EXCHANGE_RATE),
            }))
        };
        await saveInvoice(stored);
        setIsSaved(true);
    };

    const handlePrint = async () => {
        await printInvoiceNative();
    };

    const draftInvoice: GeneratedInvoice = {
        referenceNumber: draftId,
        customerName: customerName || 'زبون (مسودة)',
        detectedStack: items.map(i => i.frameworkName).filter(f => f !== 'بدون').join('، ') || 'غير محدد',
        tierInfo: 'مسودة تقديرية (1x)',
        repoComplexityMetric: items.reduce((sum, item) => sum + item.pages, 0),
        items: items.map(item => ({
            serviceName: item.name,
            technicalWeight: `إطار عمل: ${item.frameworkName} | عدد الصفحات: ${item.pages}`,
            priceIQD: item.expectedPrice,
            priceUSD: Math.round(item.expectedPrice / EXCHANGE_RATE),
        })),
        subTotalIQD: totalBase,
        subTotalUSD: Math.round(totalBase / EXCHANGE_RATE),
        discountAmountIQD: discountAmountIQD,
        discountAmountUSD: Math.round(discountAmountIQD / EXCHANGE_RATE),
        totalIQD: totalIQD,
        totalUSD: totalUSD,
        marketJustification: 'هذا عرض سعر مبدئي (Draft) قابل للتغيير. يتم اعتماد السعر والتفاصيل النهائية بعد تقديم المتطلبات النهائية وتوثيقها بشكل كامل.'
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
            <div className="lg:col-span-4 space-y-6 print:hidden">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-800">
                        <Calculator className="w-5 h-5" />
                        حاسبة الفاتورة المبدئية
                    </h2>

                    <div className="mb-6 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                        <label className="block text-sm font-bold text-slate-700 mb-2">معلومات العميل الأساسية</label>
                        <input
                            type="text"
                            placeholder="اسم الزبون / الشركة (اختياري)"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                        />
                    </div>

                    <form onSubmit={handleAddItem} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">الخدمة المطلوبة للحساب</label>
                            <select
                                value={selectedServiceId}
                                onChange={handleServiceChange}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                            >
                                {PRESET_SERVICES.map(s => (
                                    <option key={s.id} value={s.id}>{s.label}</option>
                                ))}
                            </select>
                        </div>

                        {selectedServiceId === 'custom' && (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">اسم الميزة المخصصة</label>
                                <input
                                    type="text"
                                    placeholder="مثال: نظام دردشة حية"
                                    value={newItemName}
                                    onChange={(e) => setNewItemName(e.target.value)}
                                    className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                                    required={selectedServiceId === 'custom'}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">عدد الصفحات المتوقعة</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={newItemPages}
                                    onChange={(e) => setNewItemPages(Number(e.target.value) || 1)}
                                    className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">التكلفة (المحسوبة آلياً)</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="5000"
                                    placeholder="250000"
                                    value={newItemPrice}
                                    onChange={(e) => setNewItemPrice(e.target.value ? Number(e.target.value) : '')}
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none font-bold text-slate-900"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">التقنية المطلوبة (تؤثر على البرمجيات فقط)</label>
                            <select
                                value={frameworkMultiplier.toString()}
                                onChange={(e) => setFrameworkMultiplier(Number(e.target.value))}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none mb-4 text-sm"
                            >
                                <option value="1">بدون إطار عمل (افتراضي - 1x)</option>
                                <option value="1.5">React.js (قياسي - 1.5x)</option>
                                <option value="2.5">Next.js (متقدم - 2.5x)</option>
                            </select>
                        </div>

                        <hr className="border-slate-100" />

                        <button
                            type="submit"
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 transition-all"
                        >
                            <Plus className="w-5 h-5" /> إضافة تسعيرة للخدمة
                        </button>
                    </form>

                    {/* Mini item list for easy deletion locally */}
                    {items.length > 0 && (
                        <div className="mt-6 pt-6 border-t border-slate-100">
                            <h3 className="font-bold text-slate-800 mb-3 text-sm">الخدمات المضافة ({items.length})</h3>
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                {items.map(item => (
                                    <div key={item.id} className="flex justify-between items-center p-3 bg-slate-50 border border-slate-100 rounded-lg">
                                        <div className="flex flex-col">
                                            <span className="font-medium text-slate-700 text-sm">{item.name}</span>
                                            <span className="text-xs text-slate-400 font-mono">{item.expectedPrice.toLocaleString()} د.ع</span>
                                        </div>
                                        <button onClick={() => removeItem(item.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4">
                                <label className="block text-sm font-bold text-slate-700 mb-1">نسبة الخصم الإجمالية (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={discountPercentage}
                                    onChange={(e) => setDiscountPercentage(parseInt(e.target.value) || 0)}
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 text-left outline-none"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="lg:col-span-8 print:col-span-12">
                {items.length === 0 ? (
                    <div className="h-full min-h-[500px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 p-8 text-center bg-white/50">
                        <Calculator className="w-16 h-16 text-slate-300 mb-4" />
                        <p className="text-lg">لم تقم بإضافة أي متطلبات بعد.</p>
                        <p className="text-sm mt-2 max-w-sm">أضف الخدمة وحدد المتطلبات في القائمة الجانبية لتكوين واجهة الفاتورة الرسمية بشكل آلي.</p>
                    </div>
                ) : (
                    <div className="space-y-4 animate-in fade-in duration-500">
                        <div className="flex justify-end gap-3 print:hidden">
                            <button
                                onClick={handleSavePreliminary}
                                disabled={isSaved}
                                className={`px-6 py-2.5 outline-none rounded-xl font-bold font-mono text-sm flex items-center gap-2 transition-all ${isSaved ? 'bg-green-100 text-green-700 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-900 text-white shadow-lg shadow-slate-500/30 hover:scale-105'}`}
                            >
                                <Save className="w-4 h-4" />
                                {isSaved ? 'تم حفظ المسودة ✔' : 'حفظ כمسودة 💾'}
                            </button>
                            <button
                                onClick={handlePrint}
                                className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 outline-none rounded-xl font-bold font-mono text-sm flex items-center gap-2 shadow-lg shadow-primary-500/30 transition-all hover:scale-105"
                            >
                                <Printer className="w-4 h-4" />
                                طباعة المسودة (PDF)
                            </button>
                            <button
                                onClick={() => onSwitchToInvoice(customerName)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-900 px-6 py-2.5 outline-none rounded-xl font-bold font-mono text-sm flex items-center gap-2 shadow-sm transition-all border border-slate-300"
                            >
                                الاستمرار للفاتورة النهائية &rarr;
                            </button>
                        </div>
                        <div className="bg-slate-200/50 p-1 md:p-8 rounded-3xl shadow-inner overflow-x-auto print:p-0 print:shadow-none print:bg-transparent relative">
                            <InvoicePreview invoice={draftInvoice} invoiceRef={invoiceRef} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
