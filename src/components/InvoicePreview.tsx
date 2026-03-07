import React from 'react';
import type { GeneratedInvoice } from '../lib/pricingEngine';
import { FileText, Building2, MapPin, Phone, Mail } from 'lucide-react';

interface Props {
    invoice: GeneratedInvoice | null;
    invoiceRef: React.RefObject<HTMLDivElement | null>;
}

export const InvoicePreview: React.FC<Props> = ({ invoice, invoiceRef }) => {
    if (!invoice) return null;

    const date = new Date().toLocaleDateString('ar-IQ', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    return (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden print:shadow-none print:rounded-none">
            <div
                ref={invoiceRef}
                className="p-8 md:p-12 text-slate-800"
                dir="rtl"
            >
                {/* Header */}
                <div className="flex justify-between items-start border-b-2 border-primary-500 pb-8 mb-8">
                    <div>
                        <h1 className="text-4xl font-black text-primary-900 mb-2">فاتورة عرض سعر</h1>
                        <p className="text-lg text-slate-500 font-medium">الرقم المرجعي: {invoice.referenceNumber}</p>
                        <p className="text-slate-500 mb-2">التاريخ: {date}</p>
                        {invoice.customerName && (
                            <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 inline-block min-w-[250px]">
                                <p className="text-sm font-bold text-slate-500 mb-1">السيد / الجهة المستفيدة:</p>
                                <p className="text-xl font-black text-primary-700">{invoice.customerName}</p>
                            </div>
                        )}
                    </div>
                    <div className="text-left bg-primary-50 p-4 rounded-xl border border-primary-100">
                        <h2 className="text-2xl tracking-tighter font-bold text-primary-700 font-mono mb-2 flex items-center justify-end gap-2">
                            M.H TECH <Building2 className="w-6 h-6" />
                        </h2>
                        <p className="text-sm text-slate-600 flex items-center justify-end gap-1">العراق/بغداد<MapPin className="w-4 h-4" /></p>
                        <p className="text-sm text-slate-600 flex items-center justify-end gap-1">07801814088<Phone className="w-4 h-4" /> </p>
                        <p className="text-sm text-slate-600 flex items-center justify-end gap-1">mohammed.mh21m@gmail.com<Mail className="w-4 h-4" /> </p>
                    </div>
                </div>

                {/* Project Meta */}
                <div className="bg-slate-50 rounded-xl p-6 mb-8 border border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary-600" />
                        المواصفات التقنية
                    </h3>
                    <div className="grid grid-cols-2 p-4 gap-4 bg-white rounded-lg shadow-sm border border-slate-50">
                        <div>
                            <p className="text-sm text-slate-500">لغة البرمجة / إطار العمل</p>
                            <p className="font-bold text-primary-700">{invoice.detectedStack}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-500">تصنيف التقنية (Tier)</p>
                            <p className="font-bold text-primary-700">{invoice.tierInfo}</p>
                        </div>
                    </div>
                </div>



                {/* Table */}
                <div className="mb-8">
                    <div className="overflow-x-auto">
                        <table className="w-full text-right border-collapse">
                            <thead>
                                <tr className="bg-slate-100 text-slate-600 text-sm">
                                    <th className="p-4 font-bold rounded-tr-lg w-1/2 border-b">اسم الخدمة</th>
                                    <th className="p-4 font-bold border-b">الوزن التقني</th>
                                    <th className="p-4 font-bold border-b">السعر (دينار)</th>
                                    <th className="p-4 font-bold rounded-tl-lg border-b">السعر (دولار)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoice.items.map((item, index) => (
                                    <tr key={index} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                        <td className="p-4 text-slate-700 font-medium">
                                            {item.serviceName}
                                            {index === 0 && (
                                                <div className="text-xs text-slate-400 mt-1 font-mono">
                                                    [قيمة المعيار: {item.technicalWeight} × تقنية: {invoice.tierInfo.split('(')[1]?.replace(')', '') || '1x'} × مساحة: {invoice.repoComplexityMetric}x]
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4 text-slate-500 text-sm">{item.technicalWeight}</td>
                                        <td className="p-4 text-slate-800 font-bold">{item.priceIQD.toLocaleString()} د.ع</td>
                                        <td className="p-4 text-slate-800 font-bold">${item.priceUSD.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Totals Section */}
                <div className="flex justify-end mb-8">
                    <div className="bg-primary-50 p-6 rounded-2xl w-full md:w-1/2 border border-primary-100">
                        <div className="flex justify-between items-center mb-2 text-slate-500 text-sm">
                            <span>المجموع الكلي (دينار)</span>
                            <span className="font-semibold">{invoice.subTotalIQD.toLocaleString()} د.ع</span>
                        </div>
                        {invoice.discountAmountIQD > 0 && (
                            <div className="flex justify-between items-center mb-3 text-red-600 text-sm">
                                <span>الخصم</span>
                                <span className="font-semibold">- {invoice.discountAmountIQD.toLocaleString()} د.ع</span>
                            </div>
                        )}
                        <div className="flex justify-between items-center mb-3 text-slate-700">
                            <span className="font-semibold">الصافي بعد الخصم (دينار)</span>
                            <span className="font-bold text-xl">{invoice.totalIQD.toLocaleString()} د.ع</span>
                        </div>
                        <div className="flex justify-between items-center pt-3 border-t border-primary-200 text-primary-900">
                            <span className="font-black text-lg">الصافي بـ (الدولار)</span>
                            <span className="font-black text-3xl">${invoice.totalUSD.toLocaleString()}</span>
                        </div>
                        <p className="text-xs text-primary-600 mt-2 text-center">السعر محسوب على أساس 1$ = 1500 دينار عراقي</p>
                    </div>
                </div>

                {/* Market Justification */}
                <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100 relative">
                    <div className="absolute top-0 right-0 w-1.5 h-full bg-blue-500 rounded-r-xl"></div>
                    <h3 className="font-bold text-blue-900 mb-2">مبررات السعر التقنية (مستند للسوق العراقي):</h3>
                    <p className="text-blue-800 text-sm leading-relaxed text-justify">
                        {invoice.marketJustification}
                    </p>
                </div>

                {/* Footer */}
                <div className="mt-12 text-center text-sm text-slate-400 border-t pt-6">
                    <p>هذه الفاتورة تم توليدها آلياً بناءً على التحليل التقني لمتطلبات المشروع.</p>
                    <p>This is a computer generated invoice and requires no signature.</p>
                </div>
            </div>
        </div>
    );
};
