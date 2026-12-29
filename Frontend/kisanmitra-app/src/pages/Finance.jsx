import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Plus, Download, ArrowUpRight } from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ReferenceLine,
    LabelList,
    PieChart as RePieChart,
    Pie,
    Cell,
    Legend,
} from 'recharts';
import { toast } from 'sonner';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

import AddTransactionModal from '../components/Finance/AddTransactionModal';
import ContourDivider from '../components/krishi/ContourDivider';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { useLanguage } from '../context/LanguageContext';
import { getActiveFarmerId } from '../utils/apiClient';
import { formatINR, localizeCrop, localizeStatus, KM_CHART_PALETTE, formatCompactINR } from '../utils/formatters';
import { KmChartGradients, KmChartTooltip } from '../components/krishi/ChartPrimitives';

const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

const Finance = () => {
    const { t, language } = useLanguage();
    const farmerId = getActiveFarmerId();
    const [view, setView] = useState('overview');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [financeData, setFinanceData] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchFinanceDashboard = useCallback(async (monthValue) => {
        try {
            const query = new URLSearchParams({ month: monthValue, language: 'en' });
            const res = await fetch(`/api/v1/finance/${farmerId}/dashboard?${query.toString()}`);
            const data = await res.json();
            if (data) setFinanceData(data);
        } catch (error) {
            console.error('Failed to fetch finance data:', error);
            toast.error('Could not load finance data');
        }
    }, [farmerId]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const query = new URLSearchParams({ month: selectedMonth, language: 'en' });
                const res = await fetch(`/api/v1/finance/${farmerId}/dashboard?${query.toString()}`);
                const data = await res.json();
                if (!cancelled && data) setFinanceData(data);
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to fetch finance data:', error);
                    toast.error('Could not load finance data');
                }
            }
        })();
        return () => { cancelled = true; };
    }, [selectedMonth, farmerId]);

    const handleAddTransaction = async (newTx) => {
        const payload = {
            season: 'KHARIF',
            category: newTx.category,
            amount: parseFloat(newTx.amount),
            notes: newTx.title,
            type: newTx.type,
            relatedCropId: null,
        };

        try {
            const res = await fetch(`/api/v1/finance/${farmerId}/transaction`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (result.success) {
                toast.success(`${newTx.type === 'income' ? 'Income' : 'Expense'} recorded`);
                fetchFinanceDashboard(selectedMonth);
            } else {
                toast.error('Failed to add transaction');
            }
        } catch (error) {
            console.error('Error adding transaction:', error);
            toast.error('Network error while saving transaction');
        }
    };

    const handleExportReport = () => {
        const rows = [
            ['Transaction', 'Date', 'Amount', 'Type', 'Category'],
            ...(financeData?.recent_transactions || []).map((tx) => [tx.title, tx.date, tx.amount, tx.type, tx.category || '']),
        ];
        const csv = rows
            .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'kisaanmitra-bahi-khata.csv';
        link.click();
        URL.revokeObjectURL(url);
        toast.success('Exported ledger CSV');
    };

    const totals = financeData?.totals || { totalIncome: 0, totalExpense: 0, profitOrLoss: 0, profitMarginPct: 0 };
    const cropPerformance = financeData?.crop_performance || [];
    const recentTransactions = financeData?.recent_transactions || [];
    const insights = financeData?.insights || { suggestions: [], lossCauses: [] };
    const analytics = financeData?.analytics || { cash_flow: {}, expense_categories: [], highlights: [] };
    const cashFlow = analytics.cash_flow || {};
    const expenseCategories = analytics.expense_categories || [];
    const highlights = analytics.highlights || [];
    const availableMonths = financeData?.available_months || [selectedMonth];

    const incomeVal = Number(cashFlow.income ?? totals.totalIncome ?? 0);
    const expenseVal = Number(cashFlow.expense ?? totals.totalExpense ?? 0);
    const netVal = Number(totals.profitOrLoss ?? (incomeVal - expenseVal));
    const cashSum = Math.max(incomeVal + expenseVal, 1);
    const inPct = Math.round((incomeVal / cashSum) * 100);
    const outPct = 100 - inPct;

    const cashFlowChartData = [
        { name: t('finIncome'), amount: incomeVal, fill: 'url(#kmGradLeaf)', swatch: '#7ed957' },
        { name: t('finExpense'), amount: expenseVal, fill: 'url(#kmGradClay)', swatch: '#ff7a52' },
        { name: t('finNet'), amount: Math.max(0, incomeVal - expenseVal), fill: 'url(#kmGradBrass)', swatch: '#f5b726' },
    ];

    const donutData = expenseCategories
        .map((item, idx) => ({
            name: item.title,
            value: Math.abs(Number(item.amount || 0)),
            swatch: KM_CHART_PALETTE[idx % KM_CHART_PALETTE.length],
        }))
        .filter((d) => d.value > 0)
        .sort((a, b) => b.value - a.value);
    const totalCatSpend = donutData.reduce((sum, d) => sum + d.value, 0);
    const netMarginPct = incomeVal > 0 ? Math.round((netVal / incomeVal) * 100) : 0;

    const cropChartData = cropPerformance.map((c) => ({
        name: localizeCrop(c.name, language),
        Income: Number(c.income || 0),
        Expense: Number(c.expense || 0),
        Profit: Number(c.profit || 0),
    }));
    const maxCropAbs = Math.max(1, ...cropPerformance.map((c) => Math.abs(Number(c.profit || 0))));

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Upper Open Sky Ledger Header + Split Cash Drum */}
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {t('finTitle')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                            {t('finSub')}
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', borderBottom: '1.5px solid rgba(27,21,16,0.28)', paddingBottom: '4px' }}>
                            <Calendar size={14} color="var(--km-ink-secondary)" />
                            <select
                                id="finance-month"
                                name="finance-month"
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                                style={{ border: 'none', background: 'transparent', fontWeight: 700, fontSize: '0.88rem', color: 'var(--km-ink)', cursor: 'pointer', paddingRight: '18px' }}
                            >
                                {availableMonths.map((monthValue) => (
                                    <option key={monthValue} value={monthValue}>
                                        {new Date(`${monthValue}-01T00:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button type="button" className="km-btn-secondary" onClick={handleExportReport}>
                            <Download size={15} /> {t('finCsv')}
                        </button>
                        <button type="button" className="km-btn-primary" onClick={() => setIsModalOpen(true)}>
                            <Plus size={16} /> {t('finAddEntry')}
                        </button>
                    </div>
                </div>

                {/* Open-air Net Cash Balance + Proportional Split Bar (zero KPI boxes!) */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '24px',
                    paddingTop: '14px',
                    paddingBottom: '8px',
                    borderTop: '1px solid rgba(27,21,16,0.16)',
                    alignItems: 'end',
                }}>
                    <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--km-ink-secondary)' }}>{t('finNetPos')}</div>
                        <div className="km-num" style={{
                            fontSize: 'clamp(2.2rem, 4.2vw, 3.1rem)',
                            fontWeight: 700,
                            letterSpacing: '-0.05em',
                            lineHeight: 0.95,
                            marginTop: '4px',
                            color: netVal >= 0 ? 'var(--km-ink)' : 'var(--km-clay-700)',
                        }}>
                            {netVal >= 0 ? '+' : '−'}{formatINR(netVal)}
                        </div>
                        <div style={{ fontSize: '0.78rem', marginTop: '6px', fontWeight: 600, color: netVal >= 0 ? 'var(--km-leaf-800)' : 'var(--km-clay-700)' }}>
                            <span className="km-num" style={{ fontSize: '0.72rem' }}>{Math.abs(totals.profitMarginPct || 0)}%</span> {netVal >= 0 ? t('finMargin') : t('finLoss')}
                        </div>
                    </div>

                    <div style={{ gridColumn: 'span 1' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '8px' }}>
                            <span>{t('finIncome')} <strong className="km-num" style={{ fontSize: '0.74rem', color: 'var(--km-leaf-800)' }}>{formatCurrency(incomeVal)}</strong></span>
                            <span>{t('finExpense')} <strong className="km-num" style={{ fontSize: '0.74rem', color: 'var(--km-clay-700)' }}>{formatCurrency(expenseVal)}</strong></span>
                        </div>
                        <div style={{ display: 'flex', height: '16px', gap: '3px' }}>
                            <motion.div
                                animate={{ width: `${inPct}%` }}
                                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                style={{ background: '#2f6f3e', borderRadius: '3px', minWidth: '6px' }}
                            />
                            <motion.div
                                animate={{ width: `${outPct}%` }}
                                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                style={{ background: '#c8431b', borderRadius: '3px', minWidth: '6px' }}
                            />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--km-ink-muted)', marginTop: '5px' }}>
                            <span><span className="km-num">{inPct}%</span> {t('finInflow')}</span>
                            <span><span className="km-num">{outPct}%</span> {t('finOutflow')}</span>
                        </div>
                    </div>
                </div>

                <div>
                    <AnimatedTabs
                        layoutId="finance-view-tabs"
                        activeTab={view}
                        onChange={setView}
                        tabs={[
                            { id: 'overview', label: t('finTabOverview') },
                            { id: 'crop-profit', label: t('finTabProfit') },
                            { id: 'expenses', label: t('finTabTx') },
                            { id: 'insights', label: t('finTabInsights') },
                        ]}
                    />
                </div>
            </div>

            <ContourDivider />

            {/* Lower Carved Black-Loam Plate — Charts, Crop Margins & Ruled Ledger Table */}
            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    {view === 'overview' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '36px', alignItems: 'start' }}>
                            <div>
                                <div className="km-section-head">
                                    <span>{t('finCashFlow')}</span>
                                    <span className="km-num" style={{ fontSize: '0.72rem', fontWeight: 700, color: netMarginPct >= 0 ? '#8ce063' : '#ff7a52' }}>
                                        {netMarginPct >= 0 ? `+${netMarginPct}%` : `${netMarginPct}%`} {t('finNet')}
                                    </span>
                                </div>
                                <div style={{ width: '100%', height: '270px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={cashFlowChartData} margin={{ top: 26, right: 10, left: 0, bottom: 4 }}>
                                            <KmChartGradients />
                                            <CartesianGrid strokeDasharray="3 4" stroke="rgba(243,236,224,0.1)" vertical={false} />
                                            <XAxis dataKey="name" tick={{ fill: '#f3ece0', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: 'rgba(243,236,224,0.18)' }} tickLine={false} />
                                            <YAxis tickFormatter={formatCompactINR} tick={{ fill: 'rgba(243,236,224,0.58)', fontSize: 11, fontFamily: 'Martian Mono, monospace' }} axisLine={false} tickLine={false} width={58} />
                                            <Tooltip content={<KmChartTooltip />} cursor={{ fill: 'rgba(243,236,224,0.05)' }} />
                                            <Bar dataKey="amount" radius={[8, 8, 2, 2]} barSize={58}>
                                                {cashFlowChartData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                                                <LabelList dataKey="amount" position="top" formatter={formatCompactINR} style={{ fill: '#f7f1e6', fontSize: 11, fontWeight: 700, fontFamily: 'Martian Mono, monospace' }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div>
                                <div className="km-section-head">
                                    <span>{t('finExpenseMix')}</span>
                                    {totalCatSpend > 0 && (
                                        <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>{donutData.length}</span>
                                    )}
                                </div>
                                {donutData.length > 0 ? (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 210px) minmax(0, 1fr)', gap: '20px', alignItems: 'center' }}>
                                        <div style={{ position: 'relative', width: '100%', height: '220px' }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <RePieChart>
                                                    <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">
                                                        {donutData.map((entry) => <Cell key={entry.name} fill={entry.swatch} />)}
                                                    </Pie>
                                                    <Tooltip content={<KmChartTooltip />} />
                                                </RePieChart>
                                            </ResponsiveContainer>
                                            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                                                <span style={{ fontSize: '0.68rem', color: 'rgba(243,236,224,0.58)' }}>{t('finExpense')}</span>
                                                <span className="km-num" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#f7f1e6' }}>{formatCompactINR(totalCatSpend)}</span>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
                                            {donutData.slice(0, 6).map((cat) => {
                                                const pct = totalCatSpend > 0 ? Math.round((cat.value / totalCatSpend) * 100) : 0;
                                                return (
                                                    <div key={cat.name}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px', fontSize: '0.82rem', marginBottom: '4px' }}>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: 600, color: '#f3ece0', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                <span style={{ width: '8px', height: '8px', borderRadius: '999px', background: cat.swatch, flexShrink: 0 }} />
                                                                {cat.name}
                                                            </span>
                                                            <span className="km-num" style={{ fontSize: '0.72rem', color: 'rgba(243,236,224,0.75)', flexShrink: 0 }}>
                                                                {pct}% · {formatCompactINR(cat.value)}
                                                            </span>
                                                        </div>
                                                        <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(243,236,224,0.1)', overflow: 'hidden' }}>
                                                            <div style={{ width: `${Math.max(pct, 3)}%`, height: '100%', borderRadius: '999px', background: cat.swatch }} />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ padding: '42px 0', color: 'rgba(243,236,224,0.62)', fontSize: '0.9rem', borderTop: '1px dashed rgba(243,236,224,0.18)' }}>
                                        {t('finNoCatExp')}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {view === 'crop-profit' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                            {cropChartData.length > 0 && (
                                <div style={{ width: '100%', height: '290px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={cropChartData} margin={{ top: 18, right: 12, left: 0, bottom: 4 }}>
                                            <KmChartGradients />
                                            <CartesianGrid strokeDasharray="3 4" stroke="rgba(243,236,224,0.1)" vertical={false} />
                                            <XAxis dataKey="name" tick={{ fill: '#f3ece0', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: 'rgba(243,236,224,0.18)' }} tickLine={false} />
                                            <YAxis tickFormatter={formatCompactINR} tick={{ fill: 'rgba(243,236,224,0.58)', fontSize: 11, fontFamily: 'Martian Mono, monospace' }} axisLine={false} tickLine={false} width={58} />
                                            <ReferenceLine y={0} stroke="rgba(243,236,224,0.34)" />
                                            <Tooltip content={<KmChartTooltip />} cursor={{ fill: 'rgba(243,236,224,0.05)' }} />
                                            <Legend wrapperStyle={{ fontSize: '0.78rem', paddingTop: '8px' }} />
                                            <Bar name={t('finIncome')} dataKey="Income" fill="url(#kmGradLeaf)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                                            <Bar name={t('finExpense')} dataKey="Expense" fill="url(#kmGradClay)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                                            <Bar name={t('finNet')} dataKey="Profit" fill="url(#kmGradBrass)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}

                            <div style={{ borderTop: '1px solid rgba(243,236,224,0.2)' }}>
                                {cropPerformance.length > 0 ? cropPerformance.map((crop) => {
                                    const profitNum = Number(crop.profit || 0);
                                    const incNum = Number(crop.income || 0);
                                    const roiPct = incNum > 0 ? Math.round((profitNum / incNum) * 100) : 0;
                                    const barWidth = Math.max(4, Math.round((Math.abs(profitNum) / maxCropAbs) * 100));
                                    return (
                                        <div key={crop.id} style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'minmax(0, 1.35fr) repeat(3, minmax(0, 1fr))',
                                            gap: '12px',
                                            alignItems: 'center',
                                            padding: '15px 0',
                                            borderBottom: '1px dashed rgba(243,236,224,0.18)',
                                        }}>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                    <span style={{ fontWeight: 700, fontSize: '1rem' }}>{localizeCrop(crop.name, language)}</span>
                                                    {incNum > 0 && (
                                                        <span className="km-num" style={{ fontSize: '0.68rem', fontWeight: 700, color: roiPct >= 0 ? '#8ce063' : '#ff7a52' }}>
                                                            {roiPct >= 0 ? `+${roiPct}%` : `${roiPct}%`}
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '0.76rem', color: 'rgba(243,236,224,0.58)', marginTop: '2px' }}>{crop.area} · {localizeStatus(crop.status, language)}</div>
                                                <div style={{ height: '4px', width: '100%', maxWidth: '150px', borderRadius: '999px', background: 'rgba(243,236,224,0.1)', marginTop: '7px', overflow: 'hidden' }}>
                                                    <div style={{ width: `${barWidth}%`, height: '100%', borderRadius: '999px', background: profitNum >= 0 ? '#f5b726' : '#ff7a52' }} />
                                                </div>
                                            </div>
                                            <div className="km-num" style={{ fontSize: '0.8rem', color: '#8ce063' }}>{formatCurrency(crop.income)}</div>
                                            <div className="km-num" style={{ fontSize: '0.8rem', color: '#ff7a52' }}>{formatCurrency(crop.expense)}</div>
                                            <div className="km-num" style={{ fontSize: '0.84rem', fontWeight: 700, textAlign: 'right', color: profitNum >= 0 ? '#f5b726' : '#ff7a52' }}>
                                                {formatCurrency(crop.profit)}
                                            </div>
                                        </div>
                                    );
                                }) : (
                                    <div style={{ padding: '24px 0', color: 'rgba(243,236,224,0.62)' }}>{t('finNoCropPerf')}</div>
                                )}
                            </div>
                        </div>
                    )}

                    {view === 'expenses' && (
                        <div>
                            <div className="km-section-head">
                                <span>{t('finRoznama')}</span>
                                <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>{recentTransactions.length} {t('finRows')}</span>
                            </div>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                                    <thead>
                                        <tr style={{ borderTop: '1.5px solid rgba(243,236,224,0.3)', borderBottom: '1px solid rgba(243,236,224,0.2)', color: 'rgba(243,236,224,0.62)', fontSize: '0.72rem', textAlign: 'left' }}>
                                            <th style={{ padding: '10px 8px' }}>{t('finColDate')}</th>
                                            <th style={{ padding: '10px 8px' }}>{t('finColPart')}</th>
                                            <th style={{ padding: '10px 8px', textAlign: 'right' }}>{t('finColAmt')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentTransactions.length > 0 ? recentTransactions.map((tx) => {
                                            const isPlus = String(tx.amount).startsWith('+') || String(tx.type).toLowerCase() === 'income';
                                            return (
                                                <tr key={tx.id} style={{ borderBottom: '1px dashed rgba(243,236,224,0.14)' }}>
                                                    <td className="km-num" style={{ padding: '11px 8px', fontSize: '0.74rem', color: 'rgba(243,236,224,0.62)', whiteSpace: 'nowrap' }}>{tx.date}</td>
                                                    <td style={{ padding: '11px 8px', fontWeight: 600 }}>{tx.title}</td>
                                                    <td className="km-num" style={{ padding: '11px 8px', textAlign: 'right', fontWeight: 700, color: isPlus ? '#8ce063' : '#ff7a52', whiteSpace: 'nowrap' }}>{tx.amount}</td>
                                                </tr>
                                            );
                                        }) : (
                                            <tr>
                                                <td colSpan="3" style={{ padding: '24px 8px', color: 'rgba(243,236,224,0.62)' }}>{t('finNoTx')}</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {view === 'insights' && (
                        <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                            {(highlights.length > 0 ? highlights.map((h) => ({ title: h.title || h, body: h.description || '' })) : []).concat(
                                (insights.suggestions?.length > 0 ? insights.suggestions : [
                                    { suggestionTitle: t('finSug1Title'), whyThisHelps: t('finSug1Body') },
                                    { suggestionTitle: t('finSug2Title'), whyThisHelps: t('finSug2Body') },
                                ]).map((s) => ({ title: s.suggestionTitle, body: s.whyThisHelps }))
                            ).map((item, idx) => (
                                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr) auto', gap: '14px', padding: '18px 0', borderBottom: '1px dashed rgba(243,236,224,0.18)', alignItems: 'baseline' }}>
                                    <span className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726', fontWeight: 700 }}>0{idx + 1}</span>
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{item.title}</div>
                                        {item.body && <p style={{ margin: '4px 0 0 0', fontSize: '0.86rem', color: 'rgba(243,236,224,0.72)', lineHeight: 1.5 }}>{item.body}</p>}
                                    </div>
                                    <ArrowUpRight size={16} color="#f5b726" />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <AddTransactionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleAddTransaction}
            />
        </div>
    );
};

export default Finance;
