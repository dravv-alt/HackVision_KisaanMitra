import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, ArrowRight, Eye } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

const SchemeCard = ({ title, benefitAmount, description, isTopRecommendation }) => {
    const { t } = useLanguage();
    const navigate = useNavigate();

    return (
        <div className="voice-card" style={{ borderColor: isTopRecommendation ? 'rgba(245, 183, 38, 0.4)' : 'var(--vi-rule)' }}>
            <div className="voice-card-header" style={{ justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Landmark size={18} color="var(--vi-brass)" />
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: isTopRecommendation ? 'var(--vi-brass)' : 'var(--vi-muted)' }}>
                        {isTopRecommendation ? t('vcTopRec') : t('govSchemes')}
                    </span>
                </div>
                <div className="km-num" style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--vi-leaf)' }}>
                    {benefitAmount}
                </div>
            </div>

            <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: 'var(--vi-cream)', margin: '0 0 8px 0', lineHeight: 1.25 }}>
                {title}
            </h3>

            {description && (
                <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: 'var(--vi-parchment)', lineHeight: 1.5 }}>
                    {description}
                </p>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button type="button" className="km-btn-brass" style={{ padding: '9px 12px', fontSize: '0.8rem' }} onClick={() => navigate('/schemes')}>
                    {t('vcCheckElig')} <ArrowRight size={14} />
                </button>
                <button type="button" className="km-btn-ghost-loam" style={{ padding: '9px 12px', fontSize: '0.8rem' }} onClick={() => navigate('/schemes')}>
                    <Eye size={14} /> {t('vcViewDetails')}
                </button>
            </div>
        </div>
    );
};

export default SchemeCard;
