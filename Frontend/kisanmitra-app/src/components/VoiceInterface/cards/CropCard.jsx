import React from 'react';
import { Droplet, Calendar, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

const CropCard = ({ data }) => {
    const { t } = useLanguage();
    return (
        <div className="smart-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', borderBottom: '1px solid var(--card-border)', paddingBottom: '12px' }}>
                <div style={{ fontSize: '1.5rem' }}>🌾</div>
                <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)' }}>{data.name}</h3>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('vcRecForFarm')}</span>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <StatRow icon={Droplet} label={t('vcWaterNeed')} value={data.water} />
                <StatRow icon={Calendar} label={t('vcDuration')} value={data.duration} />
                <StatRow icon={TrendingUp} label={t('vcExpected')} value={data.expected} />
                <StatRow icon={AlertTriangle} label={t('vcRisk')} value={data.risk} />
            </div>

            <button type="button" className="card-cta">
                {t('vcViewDetails')} <ArrowRight size={16} />
            </button>
        </div>
    );
};

const StatRow = ({ icon, label, value }) => (
    <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '2px' }}>
            {React.createElement(icon, { size: 14 })} {label}
        </div>
        <div style={{ fontSize: '0.95rem', fontWeight: '500', color: 'var(--text-primary)' }}>{value}</div>
    </div>
);

export default CropCard;
