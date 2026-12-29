import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import BotanicalGlyph from '../../components/krishi/BotanicalGlyph';
import ContourDivider from '../../components/krishi/ContourDivider';
import { localizeStage } from '../../utils/formatters';

const CROP_ITEMS = [
    { id: 'wheat', nameKey: 'wheat' },
    { id: 'cotton', nameKey: 'cotton' },
    { id: 'rice', nameKey: 'rice' },
    { id: 'maize', nameKey: 'maize' },
    { id: 'potato', nameKey: 'potato' },
    { id: 'onion', nameKey: 'optOnion' },
    { id: 'tomato', nameKey: 'optTomato' },
];

const CropSelection = () => {
    const navigate = useNavigate();
    const { onboardingData, updateOnboardingData } = useOnboarding();
    const { t, language } = useLanguage();
    const [season, setSeason] = useState('Kharif');
    const [selectedCrops, setSelectedCrops] = useState(onboardingData.selectedCrops || ['wheat']);

    const toggleCrop = (id) => {
        setSelectedCrops((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
    };

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <BackButton fallbackTo="/onboarding/size" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <main style={{ flex: 1, width: '100%', maxWidth: '920px', margin: '0 auto', padding: '32px 24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.6rem)', fontWeight: 800, lineHeight: 1.04, margin: 0 }}>
                        {t('obCropHeading')}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.96rem', color: 'var(--km-ink-secondary)' }}>
                        {t('obCropSub')}
                    </p>
                </div>

                <div style={{ display: 'inline-flex', width: 'fit-content', gap: '6px', padding: '4px', borderRadius: '999px', background: 'rgba(27,21,16,0.08)', border: '1px solid var(--km-border)' }}>
                    {['Kharif', 'Rabi', 'Zaid'].map((s) => {
                        const active = season === s;
                        return (
                            <button
                                key={s}
                                type="button"
                                onClick={() => setSeason(s)}
                                style={{
                                    padding: '8px 18px',
                                    borderRadius: '999px',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontWeight: 700,
                                    fontSize: '0.84rem',
                                    background: active ? 'var(--km-loam-900)' : 'transparent',
                                    color: active ? 'var(--km-brass-500)' : 'var(--km-ink)',
                                }}
                            >
                                {localizeStage(s, language)}
                            </button>
                        );
                    })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
                    {CROP_ITEMS.map((crop, idx) => {
                        const active = selectedCrops.includes(crop.id);
                        return (
                            <button
                                key={crop.id}
                                type="button"
                                onClick={() => toggleCrop(crop.id)}
                                style={{
                                    position: 'relative',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'flex-start',
                                    gap: '14px',
                                    padding: '18px 16px',
                                    borderRadius: '18px',
                                    border: active ? '2px solid var(--km-brass-500)' : '1px solid var(--km-border)',
                                    background: active ? 'linear-gradient(145deg, #2b2118 0%, #17110c 100%)' : 'var(--km-surface)',
                                    color: active ? 'var(--km-cream)' : 'var(--km-ink)',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'transform 0.16s ease, border-color 0.16s ease',
                                }}
                            >
                                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <BotanicalGlyph name={crop.id} stage="vegetative" status="ok" index={idx} size={46} />
                                    {active && (
                                        <span style={{ width: '24px', height: '24px', borderRadius: '999px', background: 'var(--km-brass-500)', color: 'var(--km-loam-900)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Check size={14} strokeWidth={3} />
                                        </span>
                                    )}
                                </div>
                                <span style={{ fontSize: '1.08rem', fontWeight: 800 }}>{t(crop.nameKey)}</span>
                            </button>
                        );
                    })}
                </div>
            </main>

            <ContourDivider />

            <section className="km-loam-plate" style={{ padding: '24px 24px 36px' }}>
                <div className="km-loam-inner" style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                    <span className="km-num" style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.72)' }}>
                        {selectedCrops.length} {t('obSelectedSuffix')}
                    </span>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button type="button" className="km-btn-ghost-loam" onClick={() => navigate('/onboarding/summary')}>
                            {t('obSkip')}
                        </button>
                        <button
                            type="button"
                            className="km-btn-brass"
                            style={{ padding: '12px 24px', fontSize: '0.94rem' }}
                            onClick={() => {
                                updateOnboardingData('selectedCrops', selectedCrops);
                                navigate('/onboarding/summary');
                            }}
                        >
                            {t('obContinue')} <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default CropSelection;
