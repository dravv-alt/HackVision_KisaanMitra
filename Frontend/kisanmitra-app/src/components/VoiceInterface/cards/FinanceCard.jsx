import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingDown, PieChart, Wallet } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

const FinanceCard = ({
    month,
    totalExpense,
    categories,
    formatted_income,
    formatted_expense,
    formatted_profit,
    total_income,
    total_expense,
    net_profit,
    top_expenses,
}) => {
    const { t } = useLanguage();
    const navigate = useNavigate();

    const resolvedExpense =
        totalExpense ?? formatted_expense ?? (total_expense !== undefined ? `₹${Number(total_expense).toLocaleString('en-IN')}` : '₹0');
    const resolvedIncome =
        formatted_income ?? (total_income !== undefined ? `₹${Number(total_income).toLocaleString('en-IN')}` : null);
    const resolvedProfit =
        formatted_profit ?? (net_profit !== undefined ? `₹${Number(net_profit).toLocaleString('en-IN')}` : null);
    const resolvedCategories = (categories || top_expenses || []).map((cat) => ({
        name: cat.name || cat.category || t('txCatOther'),
        amount: cat.amount !== undefined ? (typeof cat.amount === 'number' ? `₹${cat.amount.toLocaleString('en-IN')}` : cat.amount) : '₹0',
    }));

    return (
        <div className="voice-card">
            <div className="voice-card-header">
                <Wallet size={19} color="var(--vi-brass)" />
                <span className="voice-card-title">{month ? `${t('vcExpenseReport')} — ${month}` : t('vcFinOverview')}</span>
            </div>

            {resolvedIncome !== null && resolvedProfit !== null && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                    <div style={{ padding: '10px 12px', background: 'rgba(140, 224, 99, 0.1)', borderRadius: '10px', border: '1px solid rgba(140, 224, 99, 0.24)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--vi-leaf)', fontWeight: 700 }}>{t('vcIncome')}</div>
                        <div className="km-num" style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--vi-cream)' }}>{resolvedIncome}</div>
                    </div>
                    <div style={{ padding: '10px 12px', background: 'rgba(245, 183, 38, 0.1)', borderRadius: '10px', border: '1px solid rgba(245, 183, 38, 0.24)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--vi-brass)', fontWeight: 700 }}>{t('vcNetProfit')}</div>
                        <div className="km-num" style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--vi-cream)' }}>{resolvedProfit}</div>
                    </div>
                </div>
            )}

            <div style={{
                margin: '14px 0',
                padding: '13px 14px',
                background: 'rgba(200, 67, 27, 0.14)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 122, 82, 0.28)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
            }}>
                <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--vi-clay)', fontWeight: 700 }}>{t('vcTotalSpent')}</div>
                    <div className="km-num" style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--vi-cream)' }}>{resolvedExpense}</div>
                </div>
                <TrendingDown size={22} color="var(--vi-clay)" />
            </div>

            {resolvedCategories.length > 0 && (
                <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--vi-muted)', fontWeight: 700, marginBottom: '6px' }}>{t('vcTopCategories')}</div>
                    {resolvedCategories.map((cat, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px dashed var(--vi-rule)', fontSize: '0.86rem' }}>
                            <span style={{ color: 'var(--vi-parchment)' }}>{cat.name}</span>
                            <span className="km-num" style={{ fontWeight: 700, color: 'var(--vi-cream)' }}>{cat.amount}</span>
                        </div>
                    ))}
                </div>
            )}

            <button type="button" className="card-cta" onClick={() => navigate('/finance')}>
                <PieChart size={15} /> {t('vcViewAnalysis')}
            </button>
        </div>
    );
};

export default FinanceCard;
