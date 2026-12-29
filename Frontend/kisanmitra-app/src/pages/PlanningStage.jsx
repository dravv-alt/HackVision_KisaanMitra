import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MapComponent from '../components/MapComponent';
import BotanicalGlyph from '../components/krishi/BotanicalGlyph';
import CycleTicks from '../components/krishi/CycleTicks';
import ContourDivider from '../components/krishi/ContourDivider';
import CropSuitabilityRadar from '../components/krishi/CropSuitabilityRadar';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import { localizeCrop, localizeStatus } from '../utils/formatters';

const SOIL_MAP = {
    'Black Soil': 'black',
    'Red Soil': 'red',
    'Alluvial Soil': 'alluvial',
    black: 'black',
    red: 'red',
    alluvial: 'alluvial',
};

const toAcres = (area, unit) => {
    const num = Number(area) || 2;
    if (unit === 'hectare') return Number((num * 2.471).toFixed(2));
    if (unit === 'bigha') return Number((num * 0.62).toFixed(2));
    return num;
};

const PlanningStage = () => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const farmerId = getActiveFarmerId();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [compareIdx, setCompareIdx] = useState(1);
    const [planOutput, setPlanOutput] = useState(null);

    const [formData, setFormData] = useState({
        area: '5',
        unit: 'acre',
        soil: 'Black Soil',
        season: 'Rabi',
    });

    const handleNext = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await apiFetch('/planning/pre-seeding', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    farmer_id: farmerId,
                    season: (formData.season || 'rabi').toLowerCase(),
                    soil_type: SOIL_MAP[formData.soil] || 'alluvial',
                    land_size_acres: toAcres(formData.area, formData.unit),
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.detail || 'Planning recommendations failed');
            setPlanOutput(data);
            setStep(2);
        } catch (err) {
            setErrorMsg(err.message || 'Could not load live recommendations.');
            setPlanOutput(null);
            setStep(2);
        } finally {
            setLoading(false);
        }
    };

    const cards = planOutput?.crop_cards?.length > 0 ? planOutput.crop_cards : [
        { crop_name: 'Wheat (Sharbati)', score: 92, profit_level: 'High', reasons: ['Suitable soil and rabi season'], sowing_window_hint: '120 days' },
        { crop_name: 'Mustard', score: 84, profit_level: 'Medium-High', reasons: ['Low water requirement'], sowing_window_hint: '100 days' },
        { crop_name: 'Chickpea (Chana)', score: 80, profit_level: 'Medium', reasons: ['Nitrogen-fixing rabi pulse'], sowing_window_hint: '110 days' },
    ];

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {step === 1 ? t('plnTitle1') : t('plnTitle2')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)' }}>
                            {step === 1
                                ? t('plnSub1')
                                : `${formData.area} ${formData.unit} · ${formData.soil} · ${formData.season}`}
                        </p>
                    </div>
                    {step === 2 && (
                        <button type="button" className="km-btn-secondary" onClick={() => setStep(1)}>
                            <ArrowLeft size={15} /> {t('plnEdit')}
                        </button>
                    )}
                </div>

                {step === 1 ? (
                    <form onSubmit={handleNext} style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '24px',
                        alignItems: 'end',
                        paddingTop: '18px',
                        borderTop: '1px solid rgba(27,21,16,0.18)',
                    }}>
                        <div>
                            <label htmlFor="plan-area" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>
                                {t('plnFarmSize')}
                            </label>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'baseline' }}>
                                <input
                                    id="plan-area"
                                    type="number"
                                    min="0.1"
                                    step="any"
                                    className="km-input-line km-num"
                                    value={formData.area}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                />
                                <select
                                    className="km-select-line"
                                    style={{ width: '110px', flexShrink: 0 }}
                                    value={formData.unit}
                                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                >
                                    <option value="acre">{t('plnAcre')}</option>
                                    <option value="bigha">{t('plnBigha')}</option>
                                    <option value="hectare">{t('plnHectare')}</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="plan-soil" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>
                                {t('plnSoilType')}
                            </label>
                            <select
                                id="plan-soil"
                                className="km-select-line"
                                value={formData.soil}
                                onChange={(e) => setFormData({ ...formData, soil: e.target.value })}
                            >
                                <option value="Black Soil">{t('plnBlackSoil')}</option>
                                <option value="Red Soil">{t('plnRedSoil')}</option>
                                <option value="Alluvial Soil">{t('plnAlluvialSoil')}</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="plan-season" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>
                                {t('plnSeason')}
                            </label>
                            <select
                                id="plan-season"
                                className="km-select-line"
                                value={formData.season}
                                onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                            >
                                <option value="Rabi">{t('plnRabi')}</option>
                                <option value="Kharif">{t('plnKharif')}</option>
                                <option value="Zaid">{t('plnZaid')}</option>
                            </select>
                        </div>

                        <div>
                            <button type="submit" disabled={loading} className="km-btn-primary" style={{ width: '100%', padding: '12px 20px' }}>
                                {loading ? t('plnAnalyzing') : <>{t('plnFindBtn')} <ArrowRight size={16} /></>}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div style={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid var(--km-border)' }}>
                        <MapComponent
                            lat={30.90}
                            lon={75.85}
                            height="190px"
                            zoom={13}
                            markers={[{ lat: 30.90, lon: 75.85, popupText: 'Your Farm Location' }]}
                        />
                    </div>
                )}

                {step === 2 && errorMsg && (
                    <div style={{ fontSize: '0.86rem', color: 'var(--km-clay-700)', fontWeight: 600 }}>
                        {errorMsg} — showing fallback suggestions.
                    </div>
                )}
            </div>

            <ContourDivider />

            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    {step === 1 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
                            <div>
                                <div className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726', fontWeight: 700 }}>01</div>
                                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '4px' }}>{t('plnP1Title')}</div>
                                <p style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)', margin: '4px 0 0 0' }}>{t('plnP1Body')}</p>
                            </div>
                            <div>
                                <div className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726', fontWeight: 700 }}>02</div>
                                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '4px' }}>{t('plnP2Title')}</div>
                                <p style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)', margin: '4px 0 0 0' }}>{t('plnP2Body')}</p>
                            </div>
                            <div>
                                <div className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726', fontWeight: 700 }}>03</div>
                                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '4px' }}>{t('plnP3Title')}</div>
                                <p style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)', margin: '4px 0 0 0' }}>{t('plnP3Body')}</p>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <div className="km-section-head">
                                <span>{planOutput?.header || t('plnRanking')}</span>
                                <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>{cards.length} {t('plnCropsCount')}</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '32px', alignItems: 'start' }}>
                                <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                                    {cards.map((card, idx) => {
                                        const score = Math.round(card.score || 85);
                                        const durationText = card.sowing_window_hint || (card.crop_requirements?.duration_days ? `${card.crop_requirements.duration_days} days` : 'Season crop');
                                        const displayName = localizeCrop(card.crop_name, language);
                                        const isCompared = idx > 0 && idx === compareIdx;
                                        return (
                                            <div
                                                key={card.crop_name || idx}
                                                onMouseEnter={() => { if (idx > 0) setCompareIdx(idx); }}
                                                onClick={() => { if (idx > 0) setCompareIdx(idx); }}
                                                style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: '48px minmax(0, 1fr) auto',
                                                    gap: '16px',
                                                    alignItems: 'center',
                                                    padding: '18px 8px',
                                                    borderBottom: '1px dashed rgba(243,236,224,0.18)',
                                                    cursor: idx > 0 ? 'pointer' : 'default',
                                                    background: isCompared ? 'rgba(140, 224, 99, 0.06)' : 'transparent',
                                                    borderRadius: '10px',
                                                }}
                                            >
                                                <BotanicalGlyph name={card.crop_name} stage={idx === 1 ? 'flowering' : 'vegetative'} status="ok" index={idx} size={46} />
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{displayName}</span>
                                                        {idx === 0 && (
                                                            <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#e59c0b', color: '#1b1510', fontSize: '0.68rem', fontWeight: 800 }}>
                                                                {t('plnTopMatch')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div style={{ fontSize: '0.8rem', color: 'rgba(243,236,224,0.68)', margin: '3px 0 9px 0' }}>
                                                        {durationText} · {localizeStatus(card.profit_level || 'high', language)} {t('plnProfit')}
                                                        {card.reasons?.[0] ? ` · ${card.reasons[0]}` : ''}
                                                    </div>
                                                    <CycleTicks value={score} max={100} tone={idx === 0 ? 'brass' : 'ok'} dark ticks={20} />
                                                </div>
                                                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                                                    <div className="km-num" style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f5b726' }}>{score}<span style={{ fontSize: '0.68rem', opacity: 0.55 }}>/100</span></div>
                                                    <button
                                                        type="button"
                                                        className={idx === 0 ? 'km-btn-brass' : 'km-btn-ghost-loam'}
                                                        style={{ padding: '6px 13px', fontSize: '0.76rem' }}
                                                        onClick={(e) => { e.stopPropagation(); navigate(`/farm-management/farming?crop=${encodeURIComponent(card.crop_name)}`); }}
                                                    >
                                                        <Check size={13} /> {t('plnSelect')}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {cards.length > 0 && (
                                    <div style={{ padding: '18px', borderRadius: '18px', background: 'rgba(255,248,235,0.04)', border: '1px solid rgba(243,236,224,0.14)' }}>
                                        <CropSuitabilityRadar
                                            topCard={cards[0]}
                                            compareCard={cards[compareIdx] || null}
                                            topLabel={localizeCrop(cards[0]?.crop_name, language)}
                                            compareLabel={cards[compareIdx] ? localizeCrop(cards[compareIdx]?.crop_name, language) : null}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default PlanningStage;
