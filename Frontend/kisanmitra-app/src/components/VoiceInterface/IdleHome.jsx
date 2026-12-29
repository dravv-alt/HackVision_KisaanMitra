import React from 'react';
import { Mic, IndianRupee, Sprout, Bug, Landmark, ArrowRight } from 'lucide-react';
import AnimatedList from '../ui/AnimatedList';
import { useLanguage } from '../../context/LanguageContext';

const IdleHome = ({ onMicClick, onQuickPrompt }) => {
    const { t } = useLanguage();
    const prompts = [
        { icon: IndianRupee, text: t('viQ1') },
        { icon: Sprout, text: t('viQ2') },
        { icon: Bug, text: t('viQ3') },
        { icon: Landmark, text: t('viQ4') },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '24px' }}>
            <div style={{ marginBottom: '24px' }}>
                <button type="button" className="mic-btn-large" onClick={onMicClick} aria-label={t('viBolo')}>
                    <Mic size={40} strokeWidth={2.2} />
                </button>
            </div>

            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--vi-cream)', margin: '0 0 6px 0', textAlign: 'center' }}>
                {t('viBolo')}
            </h2>
            <p style={{ color: 'var(--vi-parchment)', margin: '0 0 30px 0', textAlign: 'center', fontSize: '0.9rem' }}>
                {t('viTapOrPick')}
            </p>

            <div style={{ width: '100%', maxWidth: '420px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--vi-muted)', marginBottom: '10px' }}>
                    {t('viTryAsking')}
                </div>
                <AnimatedList gap="10px">
                    {prompts.map((item) => (
                        <button
                            key={item.text}
                            type="button"
                            className="vi-chip"
                            onClick={() => (onQuickPrompt ? onQuickPrompt(item.text) : onMicClick())}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(245, 183, 38, 0.14)', color: 'var(--vi-brass)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {React.createElement(item.icon, { size: 17 })}
                                </div>
                                <span style={{ fontSize: '0.92rem', fontWeight: 600 }}>{item.text}</span>
                            </div>
                            <ArrowRight size={15} color="var(--vi-muted)" />
                        </button>
                    ))}
                </AnimatedList>
            </div>
        </div>
    );
};

export default IdleHome;
