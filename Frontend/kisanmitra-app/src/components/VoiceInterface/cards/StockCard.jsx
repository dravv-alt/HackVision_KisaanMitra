import React from 'react';
import { Package, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { localizeCrop, localizeStatus } from '../../../utils/formatters';

const StockCard = ({ crop_name, quantity_kg, health_status, shelf_life_days, reasons = [] }) => {
    const { t, language } = useLanguage();
    const statusLower = String(health_status || 'good').toLowerCase();
    const isCritical = statusLower === 'critical';
    const isWarning = statusLower === 'warning';
    const statusColor = isCritical || isWarning ? 'var(--vi-clay)' : 'var(--vi-leaf)';

    return (
        <div className="voice-card">
            <div className="voice-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Package size={18} color="var(--vi-brass)" />
                    <span className="voice-card-title">{localizeCrop(crop_name, language)} {t('vcStockSuffix')}</span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, color: statusColor }}>
                    {isCritical || isWarning ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
                    {localizeStatus(statusLower, language)}
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', margin: '14px 0 8px' }}>
                <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--vi-muted)', fontWeight: 700 }}>{t('vcQuantity')}</div>
                    <div className="km-num" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--vi-cream)' }}>{quantity_kg} kg</div>
                </div>
                <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--vi-muted)', fontWeight: 700 }}>{t('vcShelfLife')}</div>
                    <div className="km-num" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--vi-cream)' }}>{shelf_life_days} {t('vcDaysShort')}</div>
                </div>
            </div>

            {reasons?.length > 0 && (
                <ul style={{ margin: '8px 0 0 18px', padding: 0, fontSize: '0.82rem', color: 'var(--vi-parchment)' }}>
                    {reasons.slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}
                </ul>
            )}
        </div>
    );
};

export default StockCard;
