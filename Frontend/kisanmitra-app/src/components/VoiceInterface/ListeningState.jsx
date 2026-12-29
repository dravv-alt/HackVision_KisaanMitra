import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const ListeningState = ({ onCancel }) => {
    const { t } = useLanguage();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
            <div style={{ marginBottom: '28px' }}>
                <div className="mic-btn-active" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center', height: '32px' }}>
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div
                                key={i}
                                className="vi-wave-bar"
                                style={{ animationDelay: `${i * 0.1}s` }}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--vi-brass)', margin: '0 0 6px 0', textAlign: 'center' }}>
                {t('viListening')}
            </h2>
            <p style={{ color: 'var(--vi-parchment)', margin: '0 0 32px 0', textAlign: 'center', fontSize: '0.9rem' }}>
                {t('viListeningSub')}
            </p>

            <button type="button" onClick={onCancel} className="km-btn-ghost-loam" style={{ padding: '10px 32px' }}>
                {t('cancel')}
            </button>
        </div>
    );
};

export default ListeningState;
