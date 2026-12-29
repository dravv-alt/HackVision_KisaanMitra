import React, { useState, useEffect } from 'react';
import { Camera, Droplets, Zap, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import ContourDivider from '../components/krishi/ContourDivider';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { useLanguage } from '../context/LanguageContext';

const FarmingStage = () => {
    const { t } = useLanguage();
    const [searchParams] = useSearchParams();
    const initialCrop = searchParams.get('crop') || 'Wheat';
    const [crop, setCrop] = useState(initialCrop);
    const [stage, setStage] = useState('flowering');
    const [activeTab, setActiveTab] = useState('doctor');
    const [advisoryData, setAdvisoryData] = useState(null);
    const [loadingAdvisory, setLoadingAdvisory] = useState(false);

    useEffect(() => {
        (async () => {
            setLoadingAdvisory(true);
            try {
                const res = await apiFetch(`/farming/advisory?crop=${encodeURIComponent(crop)}&stage=${encodeURIComponent(stage)}`);
                if (res.ok) setAdvisoryData(await res.json());
            } catch (err) {
                console.error('Advisory fetch failed:', err);
            } finally {
                setLoadingAdvisory(false);
            }
        })();
    }, [crop, stage]);

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {t('frmTitle')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)' }}>
                            {t('frmSub')} <strong>{crop}</strong>.
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                        <select id="farming-crop-select" className="km-select-line" style={{ width: '130px' }} value={crop} onChange={(e) => setCrop(e.target.value)}>
                            <option value="Wheat">{t('optWheat')}</option>
                            <option value="Rice">{t('optRice')}</option>
                            <option value="Tomato">{t('optTomato')}</option>
                            <option value="Potato">{t('optPotato')}</option>
                            <option value="Onion">{t('optOnion')}</option>
                            <option value="Cotton">{t('optCotton')}</option>
                        </select>
                        <select id="farming-stage-select" className="km-select-line" style={{ width: '145px' }} value={stage} onChange={(e) => setStage(e.target.value)}>
                            <option value="sowing">{t('optSowing')}</option>
                            <option value="vegetative">{t('optVegetative')}</option>
                            <option value="flowering">{t('optFlowering')}</option>
                            <option value="fruiting">{t('optFruiting')}</option>
                            <option value="harvest_ready">{t('optHarvestReady')}</option>
                        </select>
                    </div>
                </div>

                <AnimatedTabs
                    layoutId="farming-stage-tabs"
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { id: 'doctor', label: t('frmTabDoctor'), icon: Camera },
                        { id: 'irrigation', label: t('frmTabIrrig'), icon: Droplets },
                        { id: 'inputs', label: t('frmTabInputs'), icon: Zap },
                    ]}
                />
            </div>

            <ContourDivider />

            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    {activeTab === 'doctor' && <CropDoctorPanel cropName={crop} t={t} />}
                    {activeTab === 'irrigation' && <IrrigationPanel advisory={advisoryData} loading={loadingAdvisory} t={t} />}
                    {activeTab === 'inputs' && <InputsPanel advisory={advisoryData} loading={loadingAdvisory} cropName={crop} stage={stage} t={t} />}
                </div>
            </section>
        </div>
    );
};

const CropDoctorPanel = ({ cropName, t }) => {
    const [image, setImage] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImage(URL.createObjectURL(file));
        setAnalyzing(true);
        setErrorMsg('');
        setResult(null);

        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await apiFetch(`/farming/disease-detect?crop_name=${encodeURIComponent(cropName)}`, {
                method: 'POST',
                body: formData,
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.detail || 'Disease analysis failed');
            setResult({
                disease: data.disease_name || 'Healthy',
                confidence: data.confidence,
                severity: data.severity || 'Advisory',
                cause: data.cause || 'Environmental stress or pathogen activity.',
                remedy: data.remedy || 'Monitor field conditions.',
                dosage: data.dosage || 'Follow standard guidelines',
                organic: data.organic_alternative,
                warning: data.safety_warning,
                isMock: data.is_mock,
            });
        } catch (err) {
            setErrorMsg(err.message || 'Unable to analyze leaf image.');
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '32px', alignItems: 'start' }}>
            {/* Tactile Camera Viewfinder Lens */}
            <div>
                {!image ? (
                    <label style={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '250px',
                        padding: '32px',
                        borderRadius: '18px',
                        background: 'rgba(255,248,235,0.04)',
                        border: '1px solid rgba(245,183,38,0.28)',
                        cursor: 'pointer',
                        textAlign: 'center',
                    }}>
                        {/* Corner viewfinder brackets */}
                        <span style={{ position: 'absolute', top: 14, left: 14, width: 18, height: 18, borderTop: '2px solid #f5b726', borderLeft: '2px solid #f5b726' }} />
                        <span style={{ position: 'absolute', top: 14, right: 14, width: 18, height: 18, borderTop: '2px solid #f5b726', borderRight: '2px solid #f5b726' }} />
                        <span style={{ position: 'absolute', bottom: 14, left: 14, width: 18, height: 18, borderBottom: '2px solid #f5b726', borderLeft: '2px solid #f5b726' }} />
                        <span style={{ position: 'absolute', bottom: 14, right: 14, width: 18, height: 18, borderBottom: '2px solid #f5b726', borderRight: '2px solid #f5b726' }} />
                        <Camera size={38} color="#f5b726" style={{ marginBottom: '12px' }} />
                        <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#f7f1e6' }}>{t('frmUploadTitle')}</span>
                        <span style={{ fontSize: '0.82rem', color: 'rgba(243,236,224,0.62)', marginTop: '4px' }}>{t('frmUploadHint')}</span>
                        <input type="file" accept="image/*" hidden onChange={handleUpload} />
                    </label>
                ) : (
                    <div style={{ position: 'relative', borderRadius: '18px', overflow: 'hidden' }}>
                        <img src={image} alt="Scanned leaf" style={{ width: '100%', height: '270px', objectFit: 'cover', display: 'block' }} />
                        {analyzing && (
                            <motion.div
                                initial={{ top: '0%' }}
                                animate={{ top: ['0%', '96%', '0%'] }}
                                transition={{ repeat: Infinity, duration: 2.1, ease: 'easeInOut' }}
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    right: 0,
                                    height: '3px',
                                    background: 'linear-gradient(90deg, transparent, #8ce063 35%, #f5b726 65%, transparent)',
                                    boxShadow: '0 0 18px 4px rgba(140,224,99,0.6)',
                                }}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Diagnosis Readout */}
            <div>
                <div className="km-section-head"><span>{t('frmReadout')}</span></div>
                {analyzing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px' }}>
                        <div className="km-skeleton" style={{ width: '68%' }} />
                        <div className="km-skeleton" style={{ width: '88%' }} />
                        <div className="km-skeleton" style={{ width: '54%' }} />
                    </div>
                ) : errorMsg ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div style={{ color: '#ff7a52', fontWeight: 700 }}>{errorMsg}</div>
                        <button type="button" className="km-btn-ghost-loam" style={{ width: 'fit-content' }} onClick={() => { setImage(null); setErrorMsg(''); }}>
                            <RotateCcw size={14} /> Try another photo
                        </button>
                    </div>
                ) : result ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid rgba(243,236,224,0.16)' }}>
                            <span style={{ fontSize: '1.35rem', fontWeight: 800, color: result.disease === 'Healthy' ? '#8ce063' : '#f5b726' }}>
                                {result.disease}
                            </span>
                            {result.confidence != null && (
                                <span className="km-num" style={{ fontSize: '0.78rem', color: 'rgba(243,236,224,0.72)' }}>
                                    {Math.round(result.confidence * 100)}%{result.isMock ? ' heuristic' : ''}
                                </span>
                            )}
                        </div>
                        <div>
                            <div style={{ fontSize: '0.74rem', color: 'rgba(243,236,224,0.58)', fontWeight: 600 }}>{t('frmCause')}</div>
                            <p style={{ margin: '2px 0 0 0', fontSize: '0.9rem', color: 'rgba(243,236,224,0.88)' }}>{result.cause}</p>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.74rem', color: 'rgba(243,236,224,0.58)', fontWeight: 600 }}>{t('frmTreatment')}</div>
                            <p style={{ margin: '2px 0 0 0', fontSize: '0.9rem', color: '#f7f1e6' }}>{result.remedy}</p>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px dashed rgba(243,236,224,0.18)', fontSize: '0.88rem' }}>
                            <span style={{ color: 'rgba(243,236,224,0.68)' }}>{t('frmDosage')}</span>
                            <strong style={{ color: '#8ce063' }}>{result.dosage}</strong>
                        </div>
                        {result.organic && <div style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.78)' }}><strong>{t('frmOrganic')}:</strong> {result.organic}</div>}
                        {result.warning && <div style={{ fontSize: '0.84rem', color: '#ff7a52' }}><strong>{t('frmSafety')}:</strong> {result.warning}</div>}
                        <button type="button" className="km-btn-ghost-loam" style={{ width: 'fit-content', marginTop: '6px' }} onClick={() => { setImage(null); setResult(null); }}>
                            <RotateCcw size={14} /> {t('frmScanAnother')}
                        </button>
                    </div>
                ) : (
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(243,236,224,0.64)', lineHeight: 1.55 }}>
                        {t('frmDoctorHint')}
                    </p>
                )}
            </div>
        </div>
    );
};

const IrrigationPanel = ({ advisory, loading, t }) => {
    const irr = advisory?.irrigation;
    const weather = advisory?.weather;
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '32px' }}>
            <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f5b726', marginBottom: '6px' }}>{t('frmWaterVerdict')}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#f7f1e6', marginBottom: '10px' }}>
                    {loading ? t('frmCheckingWeather') : (irr?.action_header || t('frmDefaultWater'))}
                </div>
                <p style={{ margin: 0, fontSize: '0.94rem', color: 'rgba(243,236,224,0.82)', lineHeight: 1.55 }}>
                    {irr?.spoken_advice || t('frmDefaultWaterAdvice')}
                </p>
                {irr?.detailed_reasoning && (
                    <p style={{ margin: '10px 0 0 0', fontSize: '0.84rem', color: 'rgba(243,236,224,0.6)' }}>{irr.detailed_reasoning}</p>
                )}
            </div>

            <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                {[
                    { label: t('frmTemp'), value: weather ? `${weather.temperature}°C` : '—' },
                    { label: t('frmRainForecast'), value: weather ? (weather.rain_forecast ? t('frmRainYes') : t('frmRainNo')) : '—' },
                    { label: t('frmHumidityWind'), value: weather ? `${weather.humidity}% · ${weather.wind_speed ?? '—'} km/h` : '—' },
                ].map((row) => (
                    <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px dashed rgba(243,236,224,0.16)', fontSize: '0.9rem' }}>
                        <span style={{ color: 'rgba(243,236,224,0.68)' }}>{row.label}</span>
                        <strong className="km-num" style={{ fontSize: '0.8rem', color: '#f7f1e6' }}>{row.value}</strong>
                    </div>
                ))}
            </div>
        </div>
    );
};

const InputsPanel = ({ advisory, loading, cropName, stage, t }) => {
    const inp = advisory?.inputs;

    const handleAddToInventory = async (name) => {
        try {
            const res = await apiFetch('/inventory/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    farmer_id: getActiveFarmerId(),
                    category: 'Fertilizers',
                    name,
                    quantity: 20,
                    unit: 'kg',
                    cost_per_unit: 0,
                    notes: `Recommended for ${cropName} (${stage})`,
                }),
            });
            if (res.ok) toast.success(`Added ${name} to inventory`);
        } catch (err) {
            toast.error(err.message || 'Could not save to inventory');
        }
    };

    const rows = [
        {
            tag: 'Chemical / Fertilizer',
            name: inp?.action_header || 'Balanced Stage Nutrition',
            detail: `${inp?.chemical_dosage || 'As per stage chart'} · ${inp?.safety_warning || 'Apply in calm morning hours'}`,
            addName: inp?.chemical_dosage || 'Urea (Neem Coated)',
        },
        ...(inp?.organic_alternative ? [{
            tag: 'Organic Alternative',
            name: inp.organic_alternative,
            detail: 'Standard bio dosage · lower soil stress',
            addName: inp.organic_alternative,
        }] : []),
    ];

    return (
        <div>
            <div className="km-section-head">
                <span>{t('frmRecInputs')} · {cropName} ({stage})</span>
                {loading && <span style={{ fontSize: '0.76rem', opacity: 0.6 }}>Loading...</span>}
            </div>
            {inp?.spoken_advice && (
                <p style={{ margin: '0 0 18px 0', fontSize: '0.9rem', color: 'rgba(243,236,224,0.78)', maxWidth: '680px' }}>{inp.spoken_advice}</p>
            )}
            <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                {rows.map((row) => (
                    <div key={row.tag} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '18px 0',
                        borderBottom: '1px dashed rgba(243,236,224,0.16)',
                        flexWrap: 'wrap',
                    }}>
                        <div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f5b726', marginBottom: '3px' }}>{row.tag}</div>
                            <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>{row.name}</div>
                            <div style={{ fontSize: '0.82rem', color: 'rgba(243,236,224,0.68)', marginTop: '2px' }}>{row.detail}</div>
                        </div>
                        <button type="button" className="km-btn-brass" style={{ padding: '7px 14px', fontSize: '0.78rem' }} onClick={() => handleAddToInventory(row.addName)}>
                            {t('frmAddStock')}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FarmingStage;
