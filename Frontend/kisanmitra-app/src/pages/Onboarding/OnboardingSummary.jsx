import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Languages, MapPin, Layers, Ruler, Sprout, Mic } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import ContourDivider from '../../components/krishi/ContourDivider';
import { localizeCrop } from '../../utils/formatters';

const OnboardingSummary = () => {
    const navigate = useNavigate();
    const { onboardingData, saveFarmerProfile } = useOnboarding();
    const { t, language } = useLanguage();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);

    const getLanguageDisplay = (code) => {
        const map = { hi: t('hindi'), mr: t('marathi'), en: t('english') };
        return map[code] || code;
    };

    const getSoilDisplay = (type) => {
        const map = {
            alluvial: t('obSoilAlluvial'),
            black: t('obSoilBlack'),
            red: t('obSoilRed'),
            sandy: t('obSoilSandy'),
            clay: t('obSoilClay'),
            'dont-know': t('obSoilUnknown'),
        };
        return map[type] || type;
    };

    const handleComplete = async () => {
        setIsSaving(true);
        setError(null);
        try {
            await saveFarmerProfile();
            localStorage.setItem('kisanmitra_onboarding_completed', 'true');
            localStorage.setItem('kisanmitra_onboarding', JSON.stringify({ ...onboardingData, onboardingCompleted: true }));
            navigate('/dashboard', { replace: true });
        } catch (err) {
            console.error('Error saving profile:', err);
            setError(t('obSaveError'));
        } finally {
            setIsSaving(false);
        }
    };

    const rows = [
        { icon: Languages, label: t('language'), value: getLanguageDisplay(onboardingData.language) || t('notSelected') },
        { icon: MapPin, label: t('location'), value: onboardingData.location?.village ? `${onboardingData.location.village}, ${onboardingData.location.district || ''}` : t('notSet') },
        { icon: Layers, label: t('soilType'), value: getSoilDisplay(onboardingData.soilType) || t('notSelected') },
        { icon: Ruler, label: t('farmSize'), value: onboardingData.farmSize ? `${onboardingData.farmSize} ${onboardingData.farmSizeUnit === 'Acre' ? t('acre') : t('bigha')}` : t('notSet') },
    ];

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <BackButton fallbackTo="/onboarding/crops" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <main style={{ flex: 1, width: '100%', maxWidth: '720px', margin: '0 auto', padding: '32px 24px 28px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', fontWeight: 800, lineHeight: 1.04, margin: 0 }}>
                        {t('yourInformation')}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.96rem', color: 'var(--km-ink-secondary)' }}>
                        {t('reviewDetails')}
                    </p>
                </div>

                {error && (
                    <div role="alert" style={{ padding: '12px 14px', borderRadius: '12px', background: 'var(--km-clay-soft)', color: 'var(--km-clay-700)', fontWeight: 700, fontSize: '0.88rem' }}>
                        {error}
                    </div>
                )}

                <div className="km-strip-list" style={{ marginTop: '8px' }}>
                    {rows.map((row) => (
                        <div key={row.label} className="km-strip-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', padding: '16px 4px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', color: 'var(--km-ink-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>
                                {React.createElement(row.icon, { size: 17, color: 'var(--km-leaf-700)' })}
                                {row.label}
                            </span>
                            <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--km-ink)' }}>{row.value}</span>
                        </div>
                    ))}
                    <div className="km-strip-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '16px 4px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', color: 'var(--km-ink-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>
                            <Sprout size={17} color="var(--km-leaf-700)" /> {t('crops')}
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {onboardingData.selectedCrops?.length > 0 ? (
                                onboardingData.selectedCrops.map((cropId) => (
                                    <span key={cropId} className="km-badge km-badge-green">
                                        {localizeCrop(cropId, language)}
                                    </span>
                                ))
                            ) : (
                                <span style={{ color: 'var(--km-ink-muted)', fontSize: '0.88rem' }}>{t('noneSelected')}</span>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            <ContourDivider />

            <section className="km-loam-plate" style={{ padding: '24px 24px 36px' }}>
                <div className="km-loam-inner" style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                    <button type="button" className="km-btn-ghost-loam" onClick={() => window.dispatchEvent(new Event('kisanmitra:open-voice'))}>
                        <Mic size={16} /> {t('askAssistant')}
                    </button>
                    <button
                        type="button"
                        className="km-btn-brass"
                        disabled={isSaving}
                        style={{ padding: '12px 26px', fontSize: '0.94rem' }}
                        onClick={handleComplete}
                    >
                        {isSaving ? t('saving') : t('confirmStart')} <ArrowRight size={18} />
                    </button>
                </div>
            </section>
        </div>
    );
};

export default OnboardingSummary;
