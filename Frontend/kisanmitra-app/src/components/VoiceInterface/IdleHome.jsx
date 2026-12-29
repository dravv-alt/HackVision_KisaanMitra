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
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px' }}>
            <div style={{ marginBottom: '26px', position: 'relative' }}>
                <button
                    type="button"
                    className="mic-btn-large"
                    onClick={onMicClick}
                    aria-label={t('viBolo')}
                >
                    <Mic size={44} color="#FFFFFF" />
                </button>
            </div>

            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px', textAlign: 'center', fontFamily: 'var(--font-display)' }}>
                {t('viBolo')}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '34px', textAlign: 'center', fontSize: '0.92rem' }}>
                {t('viTapOrPick')}
            </p>

            <div style={{ width: '100%', maxWidth: '420px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--km-ink-muted)', marginBottom: '12px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    {t('viTryAsking')}
                </div>

                <AnimatedList gap="10px">
                    {prompts.map((item) => (
                        <Chip
                            key={item.text}
                            icon={item.icon}
                            text={item.text}
                            onClick={() => (onQuickPrompt ? onQuickPrompt(item.text) : onMicClick())}
                        />
                    ))}
                </AnimatedList>
            </div>
        </div>
    );
};

const Chip = ({ icon, text, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            padding: '13px 16px',
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid var(--card-border)',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: '0 2px 6px rgba(24, 34, 28, 0.04)',
            transition: 'transform 0.18s ease, border-color 0.18s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.borderColor = '#2F6F3E'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--card-border)'; }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', backgroundColor: 'var(--km-neem-100)', color: 'var(--km-neem-800)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {React.createElement(icon, { size: 17 })}
            </div>
            <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)' }}>{text}</span>
        </div>
        <ArrowRight size={15} color="var(--km-ink-muted)" />
    </button>
);

export default IdleHome;
