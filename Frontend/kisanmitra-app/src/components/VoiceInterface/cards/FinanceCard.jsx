import React from 'react';
import { TrendingDown, PieChart } from 'lucide-react';
import '../styles/voice-interface.css';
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
    const resolvedExpense =
        totalExpense ?? formatted_expense ?? (total_expense !== undefined ? `₹${Number(total_expense).toLocaleString()}` : '₹0');
    const resolvedIncome =
        formatted_income ?? (total_income !== undefined ? `₹${Number(total_income).toLocaleString()}` : null);
    const resolvedProfit =
        formatted_profit ?? (net_profit !== undefined ? `₹${Number(net_profit).toLocaleString()}` : null);
    const resolvedCategories = (categories || top_expenses || []).map((cat) => ({
        name: cat.name || cat.category || 'Other',
        amount: cat.amount !== undefined ? (typeof cat.amount === 'number' ? `₹${cat.amount.toLocaleString()}` : cat.amount) : '₹0',
    }));

    return (
        <div className="voice-card">
            {/* Header */}
            <div className="voice-card-header">
                <span style={{ fontSize: '24px' }}>📊</span>
                <span className="voice-card-title">{month ? `${t('vcExpenseReport')} - ${month}` : t('vcFinOverview')}</span>
            </div>

            {resolvedIncome !== null && resolvedProfit !== null && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
                    <div style={{ padding: '10px 12px', backgroundColor: '#E8F5E9', borderRadius: '10px' }}>
                        <div style={{ fontSize: '0.72rem', color: '#2E7D32', fontWeight: 'bold', textTransform: 'uppercase' }}>{t('vcIncome')}</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#1B5E20' }}>{resolvedIncome}</div>
                    </div>
                    <div style={{ padding: '10px 12px', backgroundColor: 'var(--km-surface-tint)', borderRadius: '10px', border: '1px solid var(--km-border)' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--km-ink-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>{t('vcNetProfit')}</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--km-ink)' }}>{resolvedProfit}</div>
                    </div>
                </div>
            )}

            {/* Total Expense */}
            <div style={{
                margin: '16px 0',
                padding: '16px',
                backgroundColor: 'rgba(217, 114, 76, 0.1)', // Light Red Tint
                borderRadius: '12px',
                border: '1px solid rgba(217, 114, 76, 0.3)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                <div>
                    <div style={{ fontSize: '0.85rem', color: '#6B6358', marginBottom: '4px', fontWeight: 'bold', textTransform: 'uppercase' }}>{t('vcTotalSpent')}</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: '900', color: '#D9724C' }}>{resolvedExpense}</div>
                </div>
                <div style={{
                    padding: '8px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.5)',
                    color: '#D9724C'
                }}>
                    <TrendingDown size={24} />
                </div>
            </div>

            {/* Breakdown */}
            {resolvedCategories.length > 0 && (
                <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontSize: '0.9rem', color: '#6B6358', fontWeight: 'bold', marginBottom: '8px' }}>{t('vcTopCategories')}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {resolvedCategories.map((cat, idx) => (
                            <div key={idx} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                padding: '8px 12px', backgroundColor: 'var(--km-surface-tint)', borderRadius: '8px',
                                border: '1px solid var(--km-border)'
                            }}>
                                <span style={{ fontSize: '0.9rem', color: '#423E37' }}>{cat.name}</span>
                                <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#423E37' }}>{cat.amount}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Footer Action */}
            <div style={{
                marginTop: '16px',
                paddingTop: '12px',
                borderTop: '1px solid var(--km-border)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--km-neem-700)',
                fontWeight: 'bold',
                fontSize: '0.9rem',
                cursor: 'pointer'
            }}>
                <PieChart size={16} /> {t('vcViewAnalysis')}
            </div>
        </div>
    );
};

export default FinanceCard;
