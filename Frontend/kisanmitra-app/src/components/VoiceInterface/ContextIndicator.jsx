import React from 'react';
import { Brain } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const ContextIndicator = ({ contextItems }) => {
    const { t } = useLanguage();
    return (
        <div style={{
            background: 'rgba(245, 183, 38, 0.1)',
            border: '1px solid rgba(245, 183, 38, 0.25)',
            borderRadius: '12px',
            padding: '10px 14px',
            marginBottom: '10px',
            width: 'fit-content',
            maxWidth: '88%',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
                <Brain size={14} color="var(--vi-brass)" />
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--vi-brass)' }}>
                    {t('viContextUsed')}
                </span>
            </div>
            <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--vi-parchment)', fontSize: '0.8rem' }}>
                {contextItems.map((item, index) => (
                    <li key={index} style={{ marginBottom: '2px' }}>{item}</li>
                ))}
            </ul>
        </div>
    );
};

export default ContextIndicator;
