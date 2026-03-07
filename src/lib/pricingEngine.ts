import type { Dependencies, RepoDetails } from './github';

export interface InvoiceOptions {
    designType: 'custom' | 'template';
    appType: 'static' | 'dynamic';
    hasZainCash: boolean;
    hasDomainHosting: boolean;
    discountPercentage: number;
}

export interface InvoiceItem {
    serviceName: string;
    technicalWeight: string;
    priceIQD: number;
    priceUSD: number;
}

export interface GeneratedInvoice {
    items: InvoiceItem[];
    totalIQD: number;
    totalUSD: number;
    marketJustification: string;
    detectedStack: string;
    tierInfo: string;
    referenceNumber: string;
    subTotalIQD: number;
    subTotalUSD: number;
    discountAmountIQD: number;
    discountAmountUSD: number;
    repoComplexityMetric: number; // Added to measure Repo Scaling factor
    customerName?: string;
}

const EXCHANGE_RATE = 1500; // 1 USD = 1500 IQD

export function analyzeTechStack(repoData: RepoDetails, depsFile: { name: string; deps: Dependencies } | null) {
    let tier: 'High' | 'Medium' | 'Basic' = 'Basic';
    let multiplier = 1.0;
    let detectedStack = repoData.language || 'Unknown';
    let hasIntegrationServices = false;

    const deps = depsFile?.deps || {};
    const depsKeys = Object.keys(deps).map(k => k.toLowerCase());

    // Detect integrations
    if (depsKeys.includes('axios') || depsKeys.includes('node-fetch') || depsKeys.includes('guzzlehttp/guzzle')) {
        hasIntegrationServices = true;
    }

    // Detect High Tier (2.0x)
    if (
        depsKeys.includes('next') ||
        depsKeys.includes('flutter') ||
        depsKeys.includes('@nestjs/core') ||
        repoData.language?.toLowerCase() === 'go' ||
        repoData.language?.toLowerCase() === 'dart'
    ) {
        tier = 'High';
        multiplier = 2.0;
        if (depsKeys.includes('next')) detectedStack = 'Next.js';
        else if (depsKeys.includes('@nestjs/core')) detectedStack = 'NestJS';
        else if (repoData.language?.toLowerCase() === 'go') detectedStack = 'Go';
        else if (repoData.language?.toLowerCase() === 'dart') detectedStack = 'Flutter';
    }
    // Detect Medium Tier (1.3x)
    else if (
        depsKeys.includes('laravel/framework') ||
        depsKeys.includes('react') ||
        depsKeys.includes('vue') ||
        depsKeys.includes('express')
    ) {
        tier = 'Medium';
        multiplier = 1.3;
        if (depsKeys.includes('laravel/framework')) detectedStack = 'Laravel';
        else if (depsKeys.includes('react')) detectedStack = 'React';
        else if (depsKeys.includes('vue')) detectedStack = 'Vue.js';
        else if (depsKeys.includes('express')) detectedStack = 'Node.js (Express)';
    }
    // Basic Tier (1.0x)
    else {
        tier = 'Basic';
        multiplier = 1.0;
        if (repoData.language?.toLowerCase() === 'php') detectedStack = 'PHP (Native)';
        else if (depsKeys.includes('jquery')) detectedStack = 'jQuery';
        else detectedStack = repoData.language || 'HTML/CSS';
    }

    return { tier, multiplier, detectedStack, hasIntegrationServices };
}

function generateArabicJustification(tier: string, stack: string, complexityScale: number): string {
    let base = '';
    if (tier === 'High') {
        base += `تم اختيار التقنيات المتقدمة (${stack}) لضمان أعلى مستويات الأداء (Performance) والأمان (Security). هذه التقنيات تتطلب خبرات هندسية متخصصة ومكلفة وتوفر بنية تحتية قادرة على التوسع المستقبلي دون الحاجة لإعادة بناء النظام، مما يجعلها استثماراً حقيقياً ومستداماً للسوق العراقي الحديث. `;
    } else if (tier === 'Medium') {
        base += `تم استخدام بيئة العمل (${stack}) وهي من التقنيات القياسية والمعتمدة في السوق لتقديم توازن مثالي بين التكلفة والأداء. توفر هذه التقنيات استقراراً عالياً ودعماً مجتمعياً واسعاً يسهل عملية الصيانة المستقبلية لتطبيقات الأعمال المتوسطة. `;
    } else {
        base += `تم بناء النظام باستخدام التقنيات الأساسية (${stack}) وهي مناسبة جداً للمشاريع التعريفية البسيطة التي لا تتطلب تعقيدات برمجية أو معالجة بيانات ضخمة، مما يوفر حلاً اقتصادياً وسريعاً للعميل. `;
    }

    if (complexityScale > 10) {
        base += `نظراً لحجم المشروع المكتشف (${complexityScale} صفحات عمل تقريبية)، تم إضافة تكاليف استثنائية لإدارة تعقيدات قواعد البيانات وبنية الملفات الضخمة.`;
    }

    return base;
}

export function generateIraqiInvoice(
    repoData: RepoDetails,
    depsFile: { name: string; deps: Dependencies } | null,
    options: InvoiceOptions,
    customerName?: string
): GeneratedInvoice {

    const { tier, multiplier, detectedStack, hasIntegrationServices } = analyzeTechStack(repoData, depsFile);

    // Dynamic complexity: Assume roughly 1 logical page/view per 100KB of code natively. Limit up to 50 max.
    const estimatedPages = Math.max(1, Math.min(50, Math.round(repoData.size / 100)));
    const pagesCost = Math.max(0, estimatedPages - 1) * 25000;

    const items: InvoiceItem[] = [];

    // 1. Design Module
    const designPrice = options.designType === 'custom' ? 350000 : 75000;
    items.push({
        serviceName: options.designType === 'custom' ? 'تصميم واجهات احترافي مخصص (UI/UX - Figma)' : 'برمجة واجهات مبنية على قوالب جاهزة (Template)',
        technicalWeight: 'ثابت',
        priceIQD: designPrice,
        priceUSD: Math.round(designPrice / EXCHANGE_RATE)
    });

    // 2. Development Module
    const baseDevPrice = options.appType === 'dynamic' ? 750000 : 300000;
    const finalDevPrice = Math.round((baseDevPrice + pagesCost) * multiplier);
    items.push({
        serviceName: `تطوير النظام الأساسي (${options.appType === 'dynamic' ? 'نظام ديناميكي / لوحة تحكم' : 'صفحات تعريفية ثابتة'})`,
        technicalWeight: `إطار عمل: ${detectedStack} (${multiplier}x) | عدد الصفحات المقدرة: ~${estimatedPages}`,
        priceIQD: finalDevPrice,
        priceUSD: Math.round(finalDevPrice / EXCHANGE_RATE)
    });

    // 3. Complexity / Integrations
    if (hasIntegrationServices && options.appType === 'dynamic') {
        items.push({
            serviceName: 'هندسة وربط واجهات برمجة التطبيقات (API Integrations)',
            technicalWeight: 'High Complexity',
            priceIQD: 150000, // Fixed assumed fee for integration complexity
            priceUSD: Math.round(150000 / EXCHANGE_RATE)
        });
    }

    // 4. Add-ons
    if (options.hasZainCash) {
        items.push({
            serviceName: 'ربط بوابات الدفع الإلكتروني (Zain Cash / AsiaHawala)',
            technicalWeight: 'External Service',
            priceIQD: 150000,
            priceUSD: Math.round(150000 / EXCHANGE_RATE)
        });
    }

    if (options.hasDomainHosting) {
        items.push({
            serviceName: 'حجز النطاق العراقي (.iq) وإعداد الاستضافة (Hosting/VPS)',
            technicalWeight: 'Infrastructure',
            priceIQD: 75000,
            priceUSD: Math.round(75000 / EXCHANGE_RATE)
        });
    }

    // Totals
    const subTotalIQD = items.reduce((sum, item) => sum + item.priceIQD, 0);
    const subTotalUSD = items.reduce((sum, item) => sum + item.priceUSD, 0);

    const discountAmountIQD = Math.round(subTotalIQD * (options.discountPercentage / 100));
    const discountAmountUSD = Math.round(subTotalUSD * (options.discountPercentage / 100));

    const totalIQD = subTotalIQD - discountAmountIQD;
    const totalUSD = subTotalUSD - discountAmountUSD;

    const marketJustification = generateArabicJustification(tier, detectedStack, estimatedPages);

    return {
        items,
        subTotalIQD,
        subTotalUSD,
        discountAmountIQD,
        discountAmountUSD,
        totalIQD,
        totalUSD,
        marketJustification,
        detectedStack,
        tierInfo: `${tier} Tier (${multiplier}x)`,
        referenceNumber: `INV-${Math.floor(Math.random() * 10000)}`,
        repoComplexityMetric: estimatedPages,
        customerName
    };
}
