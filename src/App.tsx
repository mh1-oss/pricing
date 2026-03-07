import React, { useState, useRef } from 'react';
import { getRepoInfo, getRepoDependencies, parseGitHubUrl } from './lib/github';
import { generateIraqiInvoice, type GeneratedInvoice, type InvoiceOptions } from './lib/pricingEngine';
import { saveInvoice, deleteInvoice, printInvoiceNative, type StoredInvoice } from './lib/storage';
import { InvoicePreview } from './components/InvoicePreview';
import { ManualEstimator } from './components/ManualEstimator';
import { Dashboard } from './components/Dashboard';
import { Github, Loader2, Download, Settings2, Calculator, AlertCircle, FileText, PieChart } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState<'invoice' | 'estimator' | 'dashboard'>('estimator');
  const [preloadedClient, setPreloadedClient] = useState<string>('');
  const [preloadedDraftId, setPreloadedDraftId] = useState<string>(() => sessionStorage.getItem('preloadedDraftId') || '');
  const [repoUrl, setRepoUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState<GeneratedInvoice | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const [options, setOptions] = useState<InvoiceOptions>({
    designType: 'template',
    appType: 'dynamic',
    hasZainCash: false,
    hasDomainHosting: true,
    discountPercentage: 0
  });

  const invoiceRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl) return;

    const parsed = parseGitHubUrl(repoUrl);
    if (!parsed) {
      setError('رابط GitHub غير صالح، يرجى إدخال رابط مستودع صحيح.');
      return;
    }

    setLoading(true);
    setError('');
    setInvoice(null);
    setIsSaved(false);

    try {
      const { owner, repo } = parsed;
      const repoData = await getRepoInfo(owner, repo);

      if (!repoData) {
        setError('تعذر جلب تفاصيل المستودع. تأكد أنه عام وصحيح.');
        setLoading(false);
        return;
      }

      const depsData = await getRepoDependencies(owner, repo);
      const generated = generateIraqiInvoice(repoData, depsData, options, preloadedClient || undefined);

      setInvoice(generated);
    } catch {
      setError('حدث خطأ غير متوقع أثناء تحليل المستودع.');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    await printInvoiceNative();
  };

  const handleSaveInvoice = async () => {
    if (!invoice) return;
    const stored: StoredInvoice = {
      id: invoice.referenceNumber,
      type: 'final',
      clientName: invoice.customerName || parseGitHubUrl(repoUrl)?.repo || 'Unknown Repo',
      projectType: invoice.items[1]?.serviceName || 'نظام ديناميكي / لوحة تحكم',
      amountIQD: invoice.totalIQD,
      amountUSD: invoice.totalUSD,
      status: 'مدفوعة',
      date: new Date().toISOString().split('T')[0],
      items: invoice.items
    };
    await saveInvoice(stored);

    // Auto-delete the draft associated with this completion if one exists
    if (preloadedDraftId) {
      await deleteInvoice(preloadedDraftId);
      setPreloadedDraftId('');
      sessionStorage.removeItem('preloadedDraftId');
    }

    setIsSaved(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans" dir="rtl">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 print:hidden">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary-600 font-bold text-xl font-mono">
            <Calculator className="w-6 h-6" />
            M.H TECH PRICING
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('estimator')}
              className={`px-4 py-1.5 rounded-lg font-bold text-sm transition-all ${activeTab === 'estimator' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              فاتورة مبدأية
            </button>
            <button
              onClick={() => setActiveTab('invoice')}
              className={`px-4 py-1.5 rounded-lg font-bold text-sm transition-all ${activeTab === 'invoice' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              فاتورة نهائية (GitHub)
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-1.5 rounded-lg font-bold text-sm transition-all flex items-center gap-1 ${activeTab === 'dashboard' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <PieChart className="w-4 h-4" /> لوحة الإدارة
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'invoice' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* Left Panel: Configuration & Input */}
            <div className="lg:col-span-4 space-y-6 print:hidden">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-800">
                  <Github className="w-5 h-5" />
                  تحليل مستودع GitHub
                </h2>

                <form onSubmit={handleAnalyze} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">رابط المستودع (Public)</label>
                    <input
                      type="url"
                      placeholder="https://github.com/facebook/react"
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all outline-none"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      required
                    />
                  </div>

                  <hr className="border-slate-100" />

                  <h3 className="text-lg font-bold flex items-center gap-2 text-slate-800 pt-2">
                    <Settings2 className="w-5 h-5 text-primary-500" />
                    إعدادات المشروع
                  </h3>

                  <div className="space-y-3">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <label className="block text-sm font-bold text-slate-700 mb-2">نوع التصميم (UI/UX)</label>
                      <select
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500"
                        value={options.designType}
                        onChange={(e) => setOptions({ ...options, designType: e.target.value as 'template' | 'custom' })}
                      >
                        <option value="template">قالب جاهز (Template)</option>
                        <option value="custom">تصميم مخصص احترافي (Figma)</option>
                      </select>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <label className="block text-sm font-bold text-slate-700 mb-2">حجم النظام</label>
                      <select
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500"
                        value={options.appType}
                        onChange={(e) => setOptions({ ...options, appType: e.target.value as 'dynamic' | 'static' })}
                      >
                        <option value="dynamic">نظام ديناميكي / لوحة تحكم</option>
                        <option value="static">موقع تعريفي ثابت</option>
                      </select>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                      <label className="block text-sm font-bold text-slate-700">الإضافات والمميزات</label>

                      <label className="flex items-center gap-3 cursor-pointer">
                        <div className="relative flex items-center justify-center">
                          <input
                            type="checkbox"
                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded focus:ring-2 focus:ring-primary-500 checked:bg-primary-500 checked:border-primary-500 transition-all cursor-pointer"
                            checked={options.hasZainCash}
                            onChange={(e) => setOptions({ ...options, hasZainCash: e.target.checked })}
                          />
                          <svg className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-sm text-slate-600 font-medium">بوابة دفع (زين كاش / آسيا حوالة)</span>
                      </label>

                      <label className="flex items-center gap-3 cursor-pointer">
                        <div className="relative flex items-center justify-center">
                          <input
                            type="checkbox"
                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded focus:ring-2 focus:ring-primary-500 checked:bg-primary-500 checked:border-primary-500 transition-all cursor-pointer"
                            checked={options.hasDomainHosting}
                            onChange={(e) => setOptions({ ...options, hasDomainHosting: e.target.checked })}
                          />
                          <svg className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-sm text-slate-600 font-medium">استضافة + نطاق عراقي (.iq)</span>
                      </label>

                      <div className="pt-2 border-t border-slate-200/60 mt-2">
                        <label className="block text-sm font-bold text-slate-700 mb-2">نسبة الخصم (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={options.discountPercentage}
                          onChange={(e) => setOptions({ ...options, discountPercentage: parseInt(e.target.value) || 0 })}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500 text-left"
                        />
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 rounded-xl flex justify-center items-center gap-2 transition-all disabled:opacity-70"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" /> جاري تحليل الهيكلية...
                      </>
                    ) : (
                      <>
                        <Calculator className="w-5 h-5" /> تحليل مستودع الكود وإصدار الفاتورة
                      </>
                    )}
                  </button>
                </form>
              </div>

              <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 p-6 rounded-2xl border border-primary-200/50">
                <h3 className="font-bold text-primary-900 mb-2">عن محرك التسعير (V.2026)</h3>
                <p className="text-sm text-primary-800/80 leading-relaxed text-justify">
                  يقوم هذا المحرك بقراءة الهيكلية البرمجية للمشاريع (Tech Stack) من ملفات الاعتماديات، وتحديد فئة التكنولوجيا (High, Medium, Basic) وبناءً عليه يحسب كلف الإنتاج بما يتناسب مع المعايير المهنية للسوق العراقي الحديث.
                </p>
              </div>
            </div>

            {/* Right Panel: Invoice Output */}
            <div className="lg:col-span-8 print:col-span-12">
              {invoice ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="flex justify-end gap-3 print:hidden">
                    <button
                      onClick={handleSaveInvoice}
                      disabled={isSaved}
                      className={`px-6 py-2.5 outline-none rounded-xl font-bold font-mono text-sm flex items-center gap-2 transition-all ${isSaved ? 'bg-green-100 text-green-700 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-900 text-white shadow-lg shadow-slate-500/30 hover:scale-105'}`}
                    >
                      {isSaved ? 'تم الحفظ ✔' : 'حفظ في الإدارة 💾'}
                    </button>
                    <button
                      onClick={downloadPDF}
                      className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 outline-none rounded-xl font-bold font-mono text-sm flex items-center gap-2 shadow-lg shadow-primary-500/30 transition-all hover:scale-105"
                    >
                      <Download className="w-4 h-4" />
                      طباعة الفاتورة (PDF)
                    </button>
                  </div>
                  <div className="bg-slate-200/50 p-1 md:p-8 rounded-3xl shadow-inner overflow-x-auto print:p-0 print:shadow-none print:bg-transparent relative">
                    <InvoicePreview invoice={invoice} invoiceRef={invoiceRef} />
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[500px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-400 p-8 text-center bg-white/50">
                  <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                    <FileText className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-500 mb-2">لا توجد فاتورة حالياً</h3>
                  <p className="max-w-md">قم بإدخال رابط مستودع GitHub في اللوحة الجانبية، لتبدأ خوارزمية التسعير بتحليل التقنيات المستخدمة وتوليد فاتورة رسمية.</p>
                </div>
              )}
            </div>

          </div>
        ) : activeTab === 'estimator' ? (
          <ManualEstimator onSwitchToInvoice={(clientName?: string) => {
            if (clientName) setPreloadedClient(clientName);
            setActiveTab('invoice');
          }} />
        ) : (
          <Dashboard onSwitchToInvoice={(clientName?: string, draftId?: string) => {
            if (clientName) setPreloadedClient(clientName);
            if (draftId) {
              setPreloadedDraftId(draftId);
              sessionStorage.setItem('preloadedDraftId', draftId);
            }
            setActiveTab('invoice');
          }} />
        )}
      </main>
    </div>
  );
}

export default App;
