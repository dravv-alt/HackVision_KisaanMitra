import React from 'react';
import { Package, AlertTriangle, CheckCircle } from 'lucide-react';
import '../styles/voice-interface.css';
import { useLanguage } from '../../../context/LanguageContext';
import { localizeCrop, localizeStatus } from '../../../utils/formatters';

const StockCard = ({ crop_name, quantity_kg, health_status, shelf_life_days, reasons = [] }) => {
    const { t, language } = useLanguage();
    const statusLower = String(health_status || 'good').toLowerCase();
    const isCritical = statusLower === 'critical';
    const isWarning = statusLower === 'warning';
    const badgeColor = isCritical ? '#D32F2F' : isWarning ? '#EF6C00' : '#2E7D32';
    const badgeBg = isCritical ? '#FFEBEE' : isWarning ? '#FFF3E0' : '#E8F5E9';

    return (
        <div className="voice-card">
            <div className="voice-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Package size={20} color="#2F6F3E" />
                    <span className="voice-card-title">{localizeCrop(crop_name, language)} {t('vcStockSuffix')}</span>
                </div>
                <span style={{
                    padding: '4px 10px',
                    borderRadius: '12px',
                    backgroundColor: badgeBg,
                    color: badgeColor,
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                }}>
                    {isCritical || isWarning ? <AlertTriangle size={12} /> : <CheckCircle size={12} />}
                    {localizeStatus(statusLower, language)}
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', margin: '12px 0' }}>
                <div style={{ padding: '12px', backgroundColor: 'var(--km-surface-tint)', borderRadius: '10px', border: '1px solid var(--km-border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--km-ink-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>{t('vcQuantity')}</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: '900', color: 'var(--km-ink)' }}>{quantity_kg} kg</div>
                </div>
                <div style={{ padding: '12px', backgroundColor: 'var(--km-surface-tint)', borderRadius: '10px', border: '1px solid var(--km-border)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--km-ink-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>{t('vcShelfLife')}</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: '900', color: 'var(--km-ink)' }}>{shelf_life_days} {t('vcDaysShort')}</div>
                </div>
            </div>

            {reasons?.length > 0 && (
                <ul style={{ margin: '8px 0 0 18px', padding: 0, fontSize: '0.85rem', color: '#6B6358' }}>
                    {reasons.slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}
                </ul>
            )}
        </div>
    );
};

export default StockCard;
