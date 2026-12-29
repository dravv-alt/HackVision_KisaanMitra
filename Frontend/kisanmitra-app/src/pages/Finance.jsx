import React, { useState, useEffect, useCallback } from 'react';
import {
    Calendar, Plus, TrendingUp, CheckCircle, PieChart, Receipt,
    Download, Droplets, Lightbulb, Wallet, ArrowDownRight,
    Leaf, CloudRain, Tractor, Users, ArrowRight
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    PieChart as RePieChart,
    Pie,
    Cell,
    Legend,
} from 'recharts';
import { toast } from 'sonner';

import '../styles/global.css';
import AddTransactionModal from '../components/Finance/AddTransactionModal';
import SpotlightCard from '../components/ui/SpotlightCard';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import CountUp from '../components/ui/CountUp';
import AnimatedList from '../components/ui/AnimatedList';
import { BentoGrid, BentoItem } from '../components/ui/BentoGrid';
import { getActiveFarmerId } from '../utils/apiClient';

const CHART_COLORS = ['#2F6F3E', '#E59C0B', '#0369A1', '#C8431B', '#52796F', '#B87800'];

const resolveCategoryIcon = (iconName = '') => {
    const key = String(iconName).toLowerCase();
    if (key.includes('seed') || key.includes('leaf') || key.includes('sprout')) return Leaf;
    if (key.includes('water') || key.includes('drop') || key.includes('irrig')) return Droplets;
    if (key.includes('tractor') || key.includes('machin') || key.includes('equip')) return Tractor;
    if (key.includes('labor') || key.includes('labour') || key.includes('user')) return Users;
    if (key.includes('rain') || key.includes('weather')) return CloudRain;
    if (key.includes('fert') || key.includes('input')) return Lightbulb;
    if (key.includes('wallet') || key.includes('income')) return Wallet;
    return Receipt;
};

const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

const Finance = () => {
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
            if (data) {
                setFinanceData(data);
            }
        } catch (error) {
            console.error('Failed to fetch finance data:', error);
            toast.error('Could not load finance data');
        }
    }, [farmerId]);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const query = new URLSearchParams({ month: selectedMonth, language: 'en' });
                const res = await fetch(`/api/v1/finance/${farmerId}/dashboard?${query.toString()}`);
                const data = await res.json();
                if (!cancelled && data) {
                    setFinanceData(data);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to fetch finance data:', error);
                    toast.error('Could not load finance data');
                }
            }
        };
        load();
        return () => {
            cancelled = true;
        };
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
                toast.success(`${newTx.type === 'income' ? 'Income' : 'Expense'} recorded!`);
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
        link.download = 'kisanmitra-finance-report.csv';
        link.click();
        URL.revokeObjectURL(url);
        toast.success('Exported finance report CSV');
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
    const dataSource = financeData?.data_source || 'none';

    const incomeVal = Number(cashFlow.income ?? totals.totalIncome ?? 0);
    const expenseVal = Number(cashFlow.expense ?? totals.totalExpense ?? 0);
    const cashFlowChartData = [
        { name: 'Income', amount: incomeVal, fill: '#2F6F3E' },
        { name: 'Expenses', amount: expenseVal, fill: '#C8431B' },
        { name: 'Net', amount: Math.max(0, incomeVal - expenseVal), fill: '#E59C0B' },
    ];

    const donutData = expenseCategories
        .map((item) => ({
            name: item.title,
            value: Math.abs(Number(item.amount || 0)),
        }))
        .filter((d) => d.value > 0);

    const cropChartData = cropPerformance.map((c) => ({
        name: c.name,
        Income: Number(c.income || 0),
        Expense: Number(c.expense || 0),
        Profit: Number(c.profit || 0),
    }));

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 4px 0' }}>Financial Ledger</h2>
                    <p style={{ fontSize: '0.95rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                        Track income, input costs, and crop-level margins in real time.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 12px',
                        borderRadius: '11px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--km-border)',
                    }}>
                        <Calendar size={15} color="var(--km-ink-muted)" />
                        <select
                            id="finance-month"
                            name="finance-month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            style={{ border: 'none', background: 'transparent', fontWeight: 700, color: 'var(--km-ink)', cursor: 'pointer', paddingRight: '22px' }}
                        >
                            {availableMonths.map((monthValue) => (
                                <option key={monthValue} value={monthValue}>
                                    {new Date(`${monthValue}-01T00:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button type="button" className="km-btn-secondary" onClick={handleExportReport}>
                        <Download size={16} /> Export CSV
                    </button>

                    <button type="button" className="km-btn-primary" onClick={() => setIsModalOpen(true)}>
                        <Plus size={16} /> Add Entry
                    </button>
                </div>
            </div>

            {/* Animated View Switcher */}
            <div>
                <AnimatedTabs
                    layoutId="finance-view-tabs"
                    activeTab={view}
                    onChange={setView}
                    tabs={[
                        { id: 'overview', label: 'Overview', icon: TrendingUp },
                        { id: 'crop-profit', label: 'Crop Profit', icon: PieChart },
                        { id: 'expenses', label: 'Expenses', icon: Receipt },
                        { id: 'insights', label: 'AI Insights', icon: Lightbulb },
                    ]}
                />
            </div>

            {dataSource !== 'farmer-live' && dataSource !== 'none' && (
                <div style={{ fontSize: '0.82rem', color: 'var(--km-ink-muted)' }}>
                    Showing stored historical records for this period ({dataSource}).
                </div>
            )}

            {/* OVERVIEW */}
            {view === 'overview' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <BentoGrid minColWidth="240px" gap="18px">
                        <BentoItem index={0}>
                            <SummaryTile
                                title="Total Income"
                                value={totals.totalIncome}
                                sub={`${cashFlow.inflow_pct ?? 0}% of total flow`}
                                icon={Wallet}
                                color="#2F6F3E"
                                bg="#E5EFE6"
                            />
                        </BentoItem>
                        <BentoItem index={1}>
                            <SummaryTile
                                title="Total Expenses"
                                value={totals.totalExpense}
                                sub={`${cashFlow.outflow_pct ?? 0}% of total flow`}
                                icon={ArrowDownRight}
                                color="#C8431B"
                                bg="#FFF5F0"
                            />
                        </BentoItem>
                        <BentoItem index={2}>
                            <SummaryTile
                                title="Net Profit"
                                value={totals.profitOrLoss}
                                sub={`${Math.abs(totals.profitMarginPct || 0)}% ${totals.profitOrLoss >= 0 ? 'Margin' : 'Loss'}`}
                                icon={CheckCircle}
                                color={totals.profitOrLoss >= 0 ? '#251C14' : '#C8431B'}
                                bg={totals.profitOrLoss >= 0 ? '#E5EFE6' : '#FFEDD5'}
                            />
                        </BentoItem>
                    </BentoGrid>

                    <BentoGrid minColWidth="340px" gap="22px">
                        <SpotlightCard padding="24px" spotlightColor="rgba(45, 106, 79, 0.06)">
                            <div style={{ marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '1.12rem', fontWeight: 800, margin: '0 0 2px 0' }}>Cash Flow Breakdown</h3>
                                <p style={{ fontSize: '0.84rem', color: 'var(--km-ink-secondary)', margin: 0 }}>Income vs expenses vs net surplus</p>
                            </div>
                            <div style={{ width: '100%', height: '250px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={cashFlowChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#D4C8B4" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fill: '#4B4036', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} tick={{ fill: '#6F6357', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: '12px', border: '1px solid #D4C8B4' }} />
                                        <Bar dataKey="amount" radius={[10, 10, 0, 0]} barSize={56}>
                                            {cashFlowChartData.map((entry) => (
                                                <Cell key={entry.name} fill={entry.fill} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </SpotlightCard>

                        <SpotlightCard padding="24px" spotlightColor="rgba(217, 119, 6, 0.06)">
                            <div style={{ marginBottom: '12px' }}>
                                <h3 style={{ fontSize: '1.12rem', fontWeight: 800, margin: '0 0 2px 0' }}>Expense Categories</h3>
                                <p style={{ fontSize: '0.84rem', color: 'var(--km-ink-secondary)', margin: 0 }}>Where your farm capital goes</p>
                            </div>
                            {donutData.length > 0 ? (
                                <div style={{ width: '100%', height: '250px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RePieChart>
                                            <Pie
                                                data={donutData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={58}
                                                outerRadius={88}
                                                paddingAngle={3}
                                            >
                                                {donutData.map((entry, idx) => (
                                                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: '12px', border: '1px solid #D4C8B4' }} />
                                            <Legend wrapperStyle={{ fontSize: '0.8rem' }} />
                                        </RePieChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--km-ink-muted)', fontSize: '0.9rem' }}>
                                    No categorized expenses recorded for this month yet.
                                </div>
                            )}
                        </SpotlightCard>
                    </BentoGrid>
                </div>
            )}

            {/* CROP PROFIT */}
            {view === 'crop-profit' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    {cropChartData.length > 0 && (
                        <SpotlightCard padding="24px">
                            <h3 style={{ fontSize: '1.12rem', fontWeight: 800, margin: '0 0 16px 0' }}>Crop Revenue vs Cost vs Profit</h3>
                            <div style={{ width: '100%', height: '270px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={cropChartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#D4C8B4" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fill: '#4B4036', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} tick={{ fill: '#6F6357', fontSize: 11 }} axisLine={false} tickLine={false} />
                                        <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: '12px', border: '1px solid #D4C8B4' }} />
                                        <Legend />
                                        <Bar dataKey="Income" fill="#2F6F3E" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="Expense" fill="#C8431B" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="Profit" fill="#E59C0B" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </SpotlightCard>
                    )}

                    <BentoGrid minColWidth="320px" gap="18px">
                        {cropPerformance.length > 0 ? cropPerformance.map((crop, idx) => (
                            <BentoItem key={crop.id} index={idx}>
                                <SpotlightCard padding="22px">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                        <div>
                                            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>{crop.name}</h4>
                                            <span style={{ fontSize: '0.82rem', color: 'var(--km-ink-secondary)' }}>{crop.area}</span>
                                        </div>
                                        <span className={crop.trend === 'up' ? 'km-badge km-badge-green' : 'km-badge km-badge-marigold'}>
                                            {crop.status}
                                        </span>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', padding: '14px', borderRadius: '12px', backgroundColor: 'var(--km-surface-tint)', border: '1px solid var(--km-border)' }}>
                                        <div>
                                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--km-ink-muted)', textTransform: 'uppercase' }}>Income</div>
                                            <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>{formatCurrency(crop.income)}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--km-ink-muted)', textTransform: 'uppercase' }}>Cost</div>
                                            <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>{formatCurrency(crop.expense)}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--km-ink-muted)', textTransform: 'uppercase' }}>Profit</div>
                                            <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '0.96rem', color: crop.profit >= 0 ? 'var(--km-neem-700)' : 'var(--km-terracotta-600)' }}>
                                                {formatCurrency(crop.profit)}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setView('expenses')}
                                        style={{ marginTop: '14px', alignSelf: 'flex-end', background: 'none', color: 'var(--km-neem-700)', fontWeight: 700, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        Inspect Expenses <ArrowRight size={14} />
                                    </button>
                                </SpotlightCard>
                            </BentoItem>
                        )) : (
                            <div className="card" style={{ color: 'var(--km-ink-muted)' }}>No crop performance data for this period.</div>
                        )}
                    </BentoGrid>
                </div>
            )}

            {/* EXPENSES */}
            {view === 'expenses' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    <BentoGrid minColWidth="180px" gap="14px">
                        {expenseCategories.length > 0 ? expenseCategories.slice(0, 6).map((item, idx) => {
                            const IconComp = resolveCategoryIcon(item.icon || item.title);
                            return (
                                <BentoItem key={item.title} index={idx}>
                                    <SpotlightCard padding="18px">
                                        <div style={{ width: '40px', height: '40px', borderRadius: '11px', backgroundColor: 'var(--km-surface-muted)', color: CHART_COLORS[idx % CHART_COLORS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                                            <IconComp size={20} />
                                        </div>
                                        <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--km-ink)' }}>{item.title}</div>
                                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem', marginTop: '2px' }}>{formatCurrency(item.amount)}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--km-ink-muted)' }}>{item.share_pct ?? 0}% share</div>
                                    </SpotlightCard>
                                </BentoItem>
                            );
                        }) : (
                            <div className="card" style={{ color: 'var(--km-ink-muted)' }}>No expense categories recorded yet.</div>
                        )}
                    </BentoGrid>

                    <SpotlightCard padding="22px">
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 14px 0' }}>Recent Transactions</h3>
                        {recentTransactions.length > 0 ? (
                            <AnimatedList gap="8px">
                                {recentTransactions.map((tx) => (
                                    <div
                                        key={tx.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            backgroundColor: 'var(--km-surface-tint)',
                                            border: '1px solid var(--km-border)',
                                        }}
                                    >
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--km-ink)' }}>{tx.title}</div>
                                            <div style={{ fontSize: '0.76rem', color: 'var(--km-ink-muted)' }}>{tx.date}</div>
                                        </div>
                                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, color: String(tx.amount).startsWith('+') ? 'var(--km-neem-700)' : 'var(--km-ink)' }}>
                                            {tx.amount}
                                        </div>
                                    </div>
                                ))}
                            </AnimatedList>
                        ) : (
                            <div style={{ color: 'var(--km-ink-muted)', fontSize: '0.9rem' }}>No transactions yet.</div>
                        )}
                    </SpotlightCard>
                </div>
            )}

            {/* INSIGHTS */}
            {view === 'insights' && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {highlights.length > 0 && (
                        <BentoGrid minColWidth="280px" gap="16px">
                            {highlights.map((h, i) => (
                                <BentoItem key={i} index={i}>
                                    <SpotlightCard padding="20px" spotlightColor="rgba(217, 119, 6, 0.08)">
                                        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--km-marigold-700)', marginBottom: '6px' }}>Highlight</div>
                                        <div style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--km-ink)' }}>{h.title || h}</div>
                                        {h.description && <p style={{ fontSize: '0.86rem', color: 'var(--km-ink-secondary)', margin: '6px 0 0 0' }}>{h.description}</p>}
                                    </SpotlightCard>
                                </BentoItem>
                            ))}
                        </BentoGrid>
                    )}

                    <BentoGrid minColWidth="280px" gap="18px">
                        {(insights.suggestions?.length > 0 ? insights.suggestions : [
                            { suggestionTitle: 'Reduce input cost', whyThisHelps: 'Switching to organic compost for 30% of your land can save ₹1,500/acre.' },
                            { suggestionTitle: 'Optimize selling window', whyThisHelps: 'Track post-harvest mandi forecasts before selling staples immediately after harvest.' },
                        ]).map((sug, i) => (
                            <BentoItem key={i} index={i}>
                                <SpotlightCard padding="22px">
                                    <span className="km-badge km-badge-green" style={{ marginBottom: '12px', width: 'fit-content' }}>
                                        Smart Recommendation
                                    </span>
                                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 6px 0' }}>{sug.suggestionTitle}</h4>
                                    <p style={{ fontSize: '0.9rem', color: 'var(--km-ink-secondary)', margin: 0, lineHeight: 1.55 }}>{sug.whyThisHelps}</p>
                                </SpotlightCard>
                            </BentoItem>
                        ))}
                    </BentoGrid>
                </div>
            )}

            <AddTransactionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleAddTransaction}
            />
        </div>
    );
};

const SummaryTile = ({ title, value, sub, icon, color, bg }) => (
    <SpotlightCard padding="22px">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {React.createElement(icon, { size: 20 })}
            </div>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--km-ink-secondary)' }}>
                {title}
            </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--km-ink)', lineHeight: 1.1 }}>
            <CountUp to={Math.abs(Math.round(Number(value || 0)))} prefix={Number(value || 0) < 0 ? '-₹' : '₹'} />
        </div>
        <div style={{ marginTop: '8px', fontSize: '0.8rem', fontWeight: 600, color }}>{sub}</div>
    </SpotlightCard>
);

export default Finance;
