import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

const ConfirmationCard = ({ question, details = [], onConfirm, onCancel }) => {
    const { t } = useLanguage();
    return (
        <div className="voice-card" style={{ background: 'rgba(245, 183, 38, 0.1)', borderColor: 'rgba(245, 183, 38, 0.42)' }}>
            <div className="voice-card-header" style={{ borderBottomColor: 'rgba(245, 183, 38, 0.22)' }}>
                <ShieldAlert size={20} color="var(--vi-brass)" />
                <span className="voice-card-title" style={{ color: 'var(--vi-brass)' }}>{t('vcActionRequired')}</span>
            </div>

            <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--vi-cream)', margin: '12px 0', lineHeight: 1.45 }}>
                {question}
            </p>

            {details.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px', paddingTop: '8px', borderTop: '1px dashed var(--vi-rule)' }}>
                    {details.map((item, index) => (
                        <div key={index} style={{ fontSize: '0.86rem', color: 'var(--vi-parchment)' }}>
                            {typeof item === 'string' ? item : item.text}
                        </div>
                    ))}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button type="button" className="km-btn-brass" style={{ padding: '11px 16px' }} onClick={onConfirm}>
                    {t('vcYes')}
                </button>
                <button type="button" className="km-btn-ghost-loam" style={{ padding: '11px 16px' }} onClick={onCancel}>
                    {t('vcNo')}
                </button>
            </div>
        </div>
    );
};

export default ConfirmationCard;
