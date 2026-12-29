import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplet, Calendar, TrendingUp, AlertTriangle, ArrowRight, Sprout } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { localizeCrop } from '../../../utils/formatters';

const CropCard = ({ data }) => {
    const { t, language } = useLanguage();
    const navigate = useNavigate();

    return (
        <div className="smart-card">
            <div className="voice-card-header" style={{ marginBottom: '14px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(140, 224, 99, 0.14)', color: 'var(--vi-leaf)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sprout size={19} />
                </div>
                <div>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: 'var(--vi-cream)' }}>
                        {localizeCrop(data.name, language)}
                    </h3>
                    <span style={{ fontSize: '0.78rem', color: 'var(--vi-muted)' }}>{t('vcRecForFarm')}</span>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <StatRow icon={Droplet} label={t('vcWaterNeed')} value={data.water} />
                <StatRow icon={Calendar} label={t('vcDuration')} value={data.duration} />
                <StatRow icon={TrendingUp} label={t('vcExpected')} value={data.expected} />
                <StatRow icon={AlertTriangle} label={t('vcRisk')} value={data.risk} />
            </div>

            <button type="button" className="card-cta" onClick={() => navigate('/farm-management/planning')}>
                {t('vcViewDetails')} <ArrowRight size={15} />
            </button>
        </div>
    );
};

const StatRow = ({ icon, label, value }) => (
    <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', color: 'var(--vi-muted)', marginBottom: '2px' }}>
            {React.createElement(icon, { size: 13 })} {label}
        </div>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--vi-cream)' }}>{value}</div>
    </div>
);

export default CropCard;
