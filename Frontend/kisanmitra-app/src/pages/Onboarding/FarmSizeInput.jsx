import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import ContourDivider from '../../components/krishi/ContourDivider';

const FarmSizeInput = () => {
    const navigate = useNavigate();
    const { onboardingData, updateOnboardingData } = useOnboarding();
    const { t } = useLanguage();
    const [size, setSize] = useState(onboardingData.farmSize || '');
    const [unit, setUnit] = useState(onboardingData.farmSizeUnit || 'Bigha');

    const handleContinue = (e) => {
        if (e) e.preventDefault();
        updateOnboardingData('farmSize', size);
        updateOnboardingData('farmSizeUnit', unit);
        navigate('/onboarding/crops');
    };

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <BackButton fallbackTo="/onboarding/soil" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <form onSubmit={handleContinue} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 24px', gap: '28px' }}>
                    <h1 style={{ fontSize: 'clamp(1.85rem, 3.8vw, 2.75rem)', fontWeight: 800, lineHeight: 1.05, margin: 0, textAlign: 'center' }}>
                        {t('obSizeHeading')}
                    </h1>

                    <div style={{ width: '100%', maxWidth: '280px' }}>
                        <input
                            className="km-input-line km-num"
                            type="number"
                            min="0"
                            step="any"
                            placeholder="0"
                            value={size}
                            onChange={(e) => setSize(e.target.value)}
                            autoFocus
                            style={{ fontSize: 'clamp(3.6rem, 8vw, 5.2rem)', fontWeight: 800, textAlign: 'center', paddingBottom: '10px' }}
                        />
                    </div>

                    <div style={{ display: 'inline-flex', gap: '6px', padding: '4px', borderRadius: '999px', background: 'rgba(27,21,16,0.08)', border: '1px solid var(--km-border)' }}>
                        {[
                            { id: 'Bigha', label: t('bigha') },
                            { id: 'Acre', label: t('acre') },
                        ].map((item) => {
                            const active = unit === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setUnit(item.id)}
                                    style={{
                                        padding: '10px 26px',
                                        borderRadius: '999px',
                                        border: 'none',
                                        cursor: 'pointer',
                                        fontWeight: 700,
                                        fontSize: '0.9rem',
                                        background: active ? 'var(--km-loam-900)' : 'transparent',
                                        color: active ? 'var(--km-brass-500)' : 'var(--km-ink)',
                                        transition: 'background 0.16s ease, color 0.16s ease',
                                    }}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                </main>

                <ContourDivider />

                <section className="km-loam-plate" style={{ padding: '24px 24px 36px' }}>
                    <div className="km-loam-inner" style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                        <span style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.65)' }}>{t('obPressEnter')}</span>
                        <button type="submit" className="km-btn-brass" style={{ padding: '12px 26px', fontSize: '0.94rem' }}>
                            {t('obContinue')} <ArrowRight size={18} />
                        </button>
                    </div>
                </section>
            </form>
        </div>
    );
};

export default FarmSizeInput;
