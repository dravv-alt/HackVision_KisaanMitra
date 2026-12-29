import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MapPin } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import ContourDivider from '../../components/krishi/ContourDivider';

const SOIL_OPTIONS = [
    { value: 'alluvial', titleKey: 'obSoilAlluvial', descKey: 'obSoilAlluvialDesc', swatch: 'linear-gradient(135deg, #b89c6f 0%, #8c7048 100%)' },
    { value: 'black', titleKey: 'obSoilBlack', descKey: 'obSoilBlackDesc', swatch: 'linear-gradient(135deg, #3a3028 0%, #1c1612 100%)' },
    { value: 'red', titleKey: 'obSoilRed', descKey: 'obSoilRedDesc', swatch: 'linear-gradient(135deg, #b84a2a 0%, #7d2d16 100%)' },
    { value: 'sandy', titleKey: 'obSoilSandy', descKey: 'obSoilSandyDesc', swatch: 'linear-gradient(135deg, #e0c790 0%, #c09e5a 100%)' },
    { value: 'clay', titleKey: 'obSoilClay', descKey: 'obSoilClayDesc', swatch: 'linear-gradient(135deg, #8b6a4e 0%, #5c4330 100%)' },
];

const SoilTypeSelection = () => {
    const navigate = useNavigate();
    const { onboardingData, updateOnboardingData } = useOnboarding();
    const { t } = useLanguage();
    const [selected, setSelected] = useState(onboardingData.soilType || '');

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <span className="km-num" style={{ fontSize: '0.72rem', color: 'var(--km-ink-secondary)' }}>{t('obStep2of4')}</span>
                    <BackButton fallbackTo="/onboarding/location" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <main style={{ flex: 1, width: '100%', maxWidth: '880px', margin: '0 auto', padding: '32px 24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.6rem)', fontWeight: 800, lineHeight: 1.04, margin: 0 }}>
                        {t('obSoilHeading')}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.96rem', color: 'var(--km-ink-secondary)' }}>
                        {t('obSoilSub')}
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                    {SOIL_OPTIONS.map((soil) => {
                        const active = selected === soil.value;
                        return (
                            <button
                                key={soil.value}
                                type="button"
                                onClick={() => setSelected(soil.value)}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px',
                                    padding: '16px',
                                    borderRadius: '18px',
                                    border: active ? '2px solid var(--km-brass-500)' : '1px solid var(--km-border)',
                                    background: active ? 'linear-gradient(145deg, #2b2118 0%, #17110c 100%)' : 'var(--km-surface)',
                                    color: active ? 'var(--km-cream)' : 'var(--km-ink)',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'transform 0.16s ease, border-color 0.16s ease',
                                }}
                            >
                                <div style={{ width: '100%', height: '64px', borderRadius: '12px', background: soil.swatch, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '10px' }}>
                                    {active && (
                                        <span style={{ width: '26px', height: '26px', borderRadius: '999px', background: 'var(--km-brass-500)', color: 'var(--km-loam-900)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Check size={15} strokeWidth={3} />
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <div style={{ fontSize: '1.04rem', fontWeight: 800 }}>{t(soil.titleKey)}</div>
                                    <div style={{ fontSize: '0.82rem', marginTop: '3px', color: active ? 'rgba(243,236,224,0.72)' : 'var(--km-ink-secondary)' }}>
                                        {t(soil.descKey)}
                                    </div>
                                </div>
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => setSelected('dont-know')}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            gap: '10px',
                            padding: '18px',
                            borderRadius: '18px',
                            border: selected === 'dont-know' ? '2px solid var(--km-brass-500)' : '1px dashed var(--km-border-strong)',
                            background: selected === 'dont-know' ? 'linear-gradient(145deg, #2b2118 0%, #17110c 100%)' : 'transparent',
                            color: selected === 'dont-know' ? 'var(--km-cream)' : 'var(--km-ink)',
                            cursor: 'pointer',
                            textAlign: 'left',
                        }}
                    >
                        <MapPin size={24} color={selected === 'dont-know' ? 'var(--km-brass-500)' : 'var(--km-leaf-700)'} />
                        <div>
                            <div style={{ fontSize: '1.04rem', fontWeight: 800 }}>{t('obSoilUnknown')}</div>
                            <div style={{ fontSize: '0.82rem', marginTop: '3px', color: selected === 'dont-know' ? 'rgba(243,236,224,0.72)' : 'var(--km-ink-secondary)' }}>
                                {t('obSoilUnknownDesc')}
                            </div>
                        </div>
                    </button>
                </div>
            </main>

            <ContourDivider />

            <section className="km-loam-plate" style={{ padding: '24px 24px 36px' }}>
                <div className="km-loam-inner" style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        type="button"
                        className="km-btn-brass"
                        style={{ padding: '12px 26px', fontSize: '0.94rem' }}
                        onClick={() => {
                            updateOnboardingData('soilType', selected);
                            navigate('/onboarding/size');
                        }}
                    >
                        {t('obContinue')} <ArrowRight size={18} />
                    </button>
                </div>
            </section>
        </div>
    );
};

export default SoilTypeSelection;
