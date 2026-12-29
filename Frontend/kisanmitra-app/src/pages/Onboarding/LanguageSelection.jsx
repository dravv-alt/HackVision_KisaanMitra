import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Mic } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import ContourDivider from '../../components/krishi/ContourDivider';

const LANG_OPTIONS = [
    { code: 'hi', native: 'हिंदी', sub: 'Hindi' },
    { code: 'mr', native: 'मराठी', sub: 'Marathi' },
    { code: 'en', native: 'English', sub: 'English' },
];

const LanguageSelection = () => {
    const navigate = useNavigate();
    const { onboardingData, updateOnboardingData } = useOnboarding();
    const { t, changeLanguage } = useLanguage();
    const [selected, setSelected] = useState(onboardingData.language || 'hi');

    const handleSelect = (code) => {
        setSelected(code);
        changeLanguage(code);
    };

    const handleContinue = () => {
        changeLanguage(selected);
        updateOnboardingData('language', selected);
        navigate('/onboarding/location');
    };

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <BackButton fallbackTo="/login" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', maxWidth: '720px', margin: '0 auto', padding: '32px 24px' }}>
                <h1 style={{ fontSize: 'clamp(2rem, 4.2vw, 3rem)', fontWeight: 800, lineHeight: 1.04, margin: 0 }}>
                    {t('obLangHeading')}
                </h1>
                <p style={{ margin: '10px 0 28px 0', fontSize: '1rem', color: 'var(--km-ink-secondary)' }}>
                    {t('obLangSub')}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                    {LANG_OPTIONS.map((opt) => {
                        const active = selected === opt.code;
                        return (
                            <button
                                key={opt.code}
                                type="button"
                                onClick={() => handleSelect(opt.code)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '12px',
                                    padding: '20px 18px',
                                    borderRadius: '18px',
                                    border: active ? '2px solid var(--km-brass-500)' : '1px solid var(--km-border)',
                                    background: active ? 'linear-gradient(145deg, #2b2118 0%, #17110c 100%)' : 'var(--km-surface)',
                                    color: active ? 'var(--km-cream)' : 'var(--km-ink)',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'transform 0.16s ease, border-color 0.16s ease',
                                }}
                            >
                                <div>
                                    <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{opt.native}</div>
                                    <div style={{ fontSize: '0.82rem', opacity: active ? 0.72 : 0.6 }}>{opt.sub}</div>
                                </div>
                                {active
                                    ? <CheckCircle2 size={22} color="var(--km-brass-500)" />
                                    : <Circle size={22} color="var(--km-ink-muted)" />}
                            </button>
                        );
                    })}
                </div>
            </main>

            <ContourDivider />

            <section className="km-loam-plate" style={{ padding: '26px 24px 36px' }}>
                <div className="km-loam-inner" style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                    <button
                        type="button"
                        className="km-btn-ghost-loam"
                        onClick={() => window.dispatchEvent(new Event('kisanmitra:open-voice'))}
                    >
                        <Mic size={16} /> {t('obLangVoiceHint')}
                    </button>
                    <button type="button" className="km-btn-brass" style={{ padding: '12px 26px', fontSize: '0.94rem' }} onClick={handleContinue}>
                        {t('obContinue')} <ArrowRight size={18} />
                    </button>
                </div>
            </section>
        </div>
    );
};

export default LanguageSelection;
