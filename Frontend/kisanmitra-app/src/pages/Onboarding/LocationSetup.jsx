import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CheckCircle2, Info, LocateFixed } from 'lucide-react';
import { useOnboarding } from '../../context/OnboardingContext';
import { useLanguage } from '../../context/LanguageContext';
import BackButton from '../../components/BackButton';
import ContourDivider from '../../components/krishi/ContourDivider';

const LocationSetup = () => {
    const navigate = useNavigate();
    const { onboardingData, updateLocation } = useOnboarding();
    const { t } = useLanguage();
    const [editing, setEditing] = useState(false);
    const [locationData, setLocationData] = useState({
        state: onboardingData.location?.state || 'Maharashtra',
        district: onboardingData.location?.district || 'Pune',
        village: onboardingData.location?.village || 'Haveli',
        pincode: onboardingData.location?.pincode || '411001',
        lat: onboardingData.location?.lat || 18.5204,
        lon: onboardingData.location?.lon || 73.8567,
    });

    const handleConfirm = () => {
        updateLocation(locationData);
        navigate('/onboarding/soil');
    };

    return (
        <div className="km-shell km-shell--clear" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="km-rail">
                <div className="km-rail-left">
                    <span className="km-rail-mark">K</span>
                    <span className="km-rail-title">{t('kisanMitra')}</span>
                </div>
                <div className="km-rail-right">
                    <BackButton fallbackTo="/onboarding/language" ariaLabel={t('goBack')} className="km-back-btn" />
                </div>
            </header>

            <main style={{ flex: 1, width: '100%', maxWidth: '680px', margin: '0 auto', padding: '40px 24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', fontWeight: 800, lineHeight: 1.04, margin: 0 }}>
                        {t('obLocHeading')}
                    </h1>
                    <p style={{ margin: '10px 0 0 0', fontSize: '0.98rem', color: 'var(--km-ink-secondary)' }}>
                        {t('obLocSub')}
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', color: 'var(--km-ink-secondary)' }}>
                    <Info size={17} color="var(--km-leaf-700)" style={{ flexShrink: 0 }} />
                    <span>{t('obLocInfo')}</span>
                </div>
            </main>

            <ContourDivider />

            <section className="km-loam-plate" style={{ padding: '28px 24px 40px', flex: 1 }}>
                <div className="km-loam-inner" style={{ maxWidth: '680px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    <div className="km-section-head">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                            <LocateFixed size={15} color="var(--km-brass-500)" /> {t('obDetectedLoc')}
                        </span>
                        <MapPin size={15} color="var(--km-brass-500)" />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px' }}>
                        {[
                            { field: 'state', labelKey: 'obState' },
                            { field: 'district', labelKey: 'district' },
                            { field: 'village', labelKey: 'obVillage' },
                        ].map((row) => (
                            <label key={row.field} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <span style={{ fontSize: '0.76rem', color: 'rgba(243,236,224,0.62)', fontWeight: 600 }}>
                                    {t(row.labelKey)}
                                </span>
                                {editing ? (
                                    <input
                                        type="text"
                                        className="km-input-line"
                                        value={locationData[row.field]}
                                        onChange={(e) => setLocationData((prev) => ({ ...prev, [row.field]: e.target.value }))}
                                    />
                                ) : (
                                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--km-cream)', paddingBottom: '8px', borderBottom: '1px dashed rgba(243,236,224,0.2)' }}>
                                        {locationData[row.field]}
                                    </span>
                                )}
                            </label>
                        ))}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', paddingTop: '8px' }}>
                        <button type="button" className="km-btn-brass" style={{ padding: '12px 24px', fontSize: '0.94rem' }} onClick={handleConfirm}>
                            <CheckCircle2 size={18} /> {t('obConfirmLoc')}
                        </button>
                        <button type="button" className="km-btn-ghost-loam" onClick={() => setEditing((v) => !v)}>
                            {editing ? t('save') : t('obChangeManual')}
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default LocationSetup;
