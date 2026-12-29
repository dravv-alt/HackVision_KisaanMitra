import React, { useState, useEffect } from 'react';
import { Camera, Droplets, Zap, AlertTriangle, CheckCircle, CloudRain } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import '../styles/global.css';

const FarmingStage = () => {
    const [searchParams] = useSearchParams();
    const initialCrop = searchParams.get('crop') || 'Wheat';
    const [crop, setCrop] = useState(initialCrop);
    const [stage, setStage] = useState('flowering');
    const [activeTab, setActiveTab] = useState('doctor'); // doctor | irrigation | inputs
    const [advisoryData, setAdvisoryData] = useState(null);
    const [loadingAdvisory, setLoadingAdvisory] = useState(false);

    useEffect(() => {
        const fetchAdvisory = async () => {
            setLoadingAdvisory(true);
            try {
                const res = await apiFetch(`/farming/advisory?crop=${encodeURIComponent(crop)}&stage=${encodeURIComponent(stage)}`);
                if (res.ok) {
                    setAdvisoryData(await res.json());
                }
            } catch (err) {
                console.error('Advisory fetch failed:', err);
            } finally {
                setLoadingAdvisory(false);
            }
        };
        fetchAdvisory();
    }, [crop, stage]);

    return (
        <div style={{ paddingBottom: '80px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 2px 0' }}>Farming Stage</h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                        Diagnose leaf health, plan irrigation, and optimize inputs for {crop}.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <select
                        id="farming-crop-select"
                        name="farming-crop"
                        value={crop}
                        onChange={(e) => setCrop(e.target.value)}
                        style={{ padding: '9px 36px 9px 14px', borderRadius: '10px', border: '1px solid var(--km-border-strong)', backgroundColor: 'var(--km-surface)', fontWeight: 600, color: 'var(--km-ink)' }}
                    >
                        <option value="Wheat">Wheat</option>
                        <option value="Rice">Rice</option>
                        <option value="Tomato">Tomato</option>
                        <option value="Potato">Potato</option>
                        <option value="Onion">Onion</option>
                        <option value="Cotton">Cotton</option>
                    </select>
                    <select
                        id="farming-stage-select"
                        name="farming-stage"
                        value={stage}
                        onChange={(e) => setStage(e.target.value)}
                        style={{ padding: '9px 36px 9px 14px', borderRadius: '10px', border: '1px solid var(--km-border-strong)', backgroundColor: 'var(--km-surface)', fontWeight: 600, color: 'var(--km-ink)' }}
                    >
                        <option value="sowing">Sowing</option>
                        <option value="vegetative">Vegetative</option>
                        <option value="flowering">Flowering</option>
                        <option value="fruiting">Fruiting</option>
                        <option value="harvest_ready">Harvest Ready</option>
                    </select>
                </div>
            </div>

            {/* Animated Tabs */}
            <div style={{ marginBottom: '24px' }}>
                <AnimatedTabs
                    layoutId="farming-stage-tabs"
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { id: 'doctor', label: 'Crop Doctor', icon: Camera },
                        { id: 'irrigation', label: 'Smart Irrigation', icon: Droplets },
                        { id: 'inputs', label: 'Input Optimizer', icon: Zap },
                    ]}
                />
            </div>

            {/* Content Area */}
            {activeTab === 'doctor' && <CropDoctorSection cropName={crop} />}
            {activeTab === 'irrigation' && <IrrigationSection advisory={advisoryData} loading={loadingAdvisory} />}
            {activeTab === 'inputs' && <InputOptimizerSection advisory={advisoryData} loading={loadingAdvisory} cropName={crop} stage={stage} />}
        </div>
    );
};

// 1. Crop Doctor Component
const CropDoctorSection = ({ cropName = 'Wheat' }) => {
    const [image, setImage] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const handleUpload = async (e) => {
        const file = e.target.files[0];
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
                body: formData
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.detail || 'Disease analysis failed');
            }
            setResult({
                disease: data.disease_name || 'Healthy',
                confidence: data.confidence,
                severity: data.severity || 'Advisory',
                cause: data.cause || 'Environmental stress or pathogen activity.',
                remedy: data.remedy || 'Monitor field conditions.',
                dosage: data.dosage || 'Follow standard guidelines',
                organic: data.organic_alternative,
                warning: data.safety_warning,
                isMock: data.is_mock
            });
        } catch (err) {
            setErrorMsg(err.message || 'Unable to analyze leaf image.');
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <div className="card">
            <h3 style={{ marginBottom: '16px' }}>Crop Diagnosis</h3>

            {!image ? (
                <label style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px dashed var(--color-border)',
                    borderRadius: '12px',
                    padding: '40px 20px',
                    cursor: 'pointer',
                    backgroundColor: '#FAFAFA'
                }}>
                    <Camera size={48} color="#9E9E9E" style={{ marginBottom: '12px' }} />
                    <span style={{ fontWeight: '500', color: 'var(--color-text-dark)' }}>Take a Photo or Upload</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>of the affected leaf</span>
                    <input type="file" accept="image/*" hidden onChange={handleUpload} />
                </label>
            ) : (
                <div>
                    <div style={{ position: 'relative', borderRadius: '14px', overflow: 'hidden', marginBottom: '16px' }}>
                        <img src={image} alt="Crop" style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                        {analyzing && (
                            <>
                                <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(19, 42, 32, 0.28)', backdropFilter: 'blur(1px)' }} />
                                <motion.div
                                    initial={{ top: '0%' }}
                                    animate={{ top: ['0%', '96%', '0%'] }}
                                    transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                                    style={{
                                        position: 'absolute',
                                        left: 0,
                                        right: 0,
                                        height: '3px',
                                        background: 'linear-gradient(90deg, transparent 0%, #86EFAC 35%, #FCD34D 65%, transparent 100%)',
                                        boxShadow: '0 0 18px 4px rgba(134, 239, 172, 0.65)',
                                    }}
                                />
                            </>
                        )}
                    </div>

                    {analyzing ? (
                        <div style={{ textAlign: 'center', padding: '20px' }}>
                            <div className="spinner" style={{ marginBottom: '8px' }}>⏳</div>
                            <p>Analyzing crop health...</p>
                        </div>
                    ) : errorMsg ? (
                        <div style={{ padding: '12px', backgroundColor: '#FFEBEE', color: '#C62828', borderRadius: '8px' }}>
                            {errorMsg}
                            <button onClick={() => { setImage(null); setErrorMsg(''); }} style={{ marginTop: '12px', width: '100%', padding: '10px', border: '1px solid #C62828', borderRadius: '8px', background: 'white', cursor: 'pointer' }}>
                                Try Another Image
                            </button>
                        </div>
                    ) : result ? (
                        <div style={{ animation: 'fadeIn 0.5s' }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                padding: '12px',
                                backgroundColor: result.disease === 'Healthy' ? '#E8F5E9' : '#FFF3E0',
                                borderRadius: '8px',
                                color: result.disease === 'Healthy' ? '#2E7D32' : '#EF6C00',
                                marginBottom: '16px'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <AlertTriangle size={20} />
                                    <span style={{ fontWeight: 'bold' }}>{result.disease} ({result.severity})</span>
                                </div>
                                {result.confidence != null && (
                                    <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>
                                        {Math.round(result.confidence * 100)}% conf{result.isMock ? ' (heuristic)' : ''}
                                    </span>
                                )}
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Cause</h4>
                                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>{result.cause}</p>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <h4 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>Recommended Treatment</h4>
                                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-dark)' }}>{result.remedy}</p>
                            </div>

                            <div style={{ padding: '12px', backgroundColor: '#E8F5E9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <span style={{ fontSize: '0.9rem' }}>Dosage:</span>
                                <span style={{ fontWeight: 'bold', color: '#2E7D32' }}>{result.dosage}</span>
                            </div>

                            {result.organic && (
                                <div style={{ padding: '10px', backgroundColor: '#F1F8E9', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '8px' }}>
                                    <strong>Organic Option:</strong> {result.organic}
                                </div>
                            )}
                            {result.warning && (
                                <div style={{ padding: '10px 12px', backgroundColor: '#FDF2D6', borderRadius: '10px', fontSize: '0.85rem', color: '#92400E' }}>
                                    <strong>Safety:</strong> {result.warning}
                                </div>
                            )}

                            <button onClick={() => { setImage(null); setResult(null); }} style={{ marginTop: '16px', width: '100%', padding: '12px', border: '1px solid var(--color-border)', borderRadius: '8px', background: 'white', cursor: 'pointer' }}>
                                Analyze Another
                            </button>
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
};

// 2. Smart Irrigation Component
const IrrigationSection = ({ advisory, loading }) => {
    const irr = advisory?.irrigation;
    const weather = advisory?.weather;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card" style={{ background: 'linear-gradient(to right, #E3F2FD, #FFFFFF)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <Droplets size={24} color="#0288D1" />
                    <h3 style={{ margin: 0 }}>Watering Advice</h3>
                </div>

                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0288D1', marginBottom: '8px' }}>
                    {loading ? 'Checking weather...' : (irr?.action_header || 'Check Field Moisture')}
                </div>
                <p style={{ fontSize: '0.95rem', color: 'var(--color-text-dark)', marginBottom: '8px' }}>
                    {irr?.spoken_advice || 'Inspect top 5cm soil before scheduling morning irrigation.'}
                </p>
                {irr?.detailed_reasoning && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: 0 }}>
                        {irr.detailed_reasoning}
                    </p>
                )}
            </div>

            <div className="card">
                <h4 style={{ marginBottom: '12px' }}>Current Weather Context</h4>
                {[
                    { label: 'Temperature', value: weather ? `${weather.temperature}°C` : '28°C', icon: <CheckCircle size={16} color="green" /> },
                    { label: 'Rain Forecast (24-48h)', value: weather ? (weather.rain_forecast ? 'Rain Expected' : 'Clear / Dry') : 'Checking', icon: <CloudRain size={16} color="blue" /> },
                    { label: 'Humidity & Wind', value: weather ? `${weather.humidity}% • ${weather.wind_speed ?? 10} km/h` : 'Moderate', icon: <Droplets size={16} color="orange" /> },
                ].map((item, i) => (
                    <div key={i} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '12px 0',
                        borderBottom: i !== 2 ? '1px solid var(--color-border)' : 'none'
                    }}>
                        <span>{item.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: '600' }}>
                            {item.value} {item.icon}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// 3. Input Optimizer Component
const InputOptimizerSection = ({ advisory, loading, cropName, stage }) => {
    const inp = advisory?.inputs;
    const [savedMsg, setSavedMsg] = useState('');

    const handleAddToInventory = async (name, category) => {
        try {
            const res = await apiFetch('/inventory/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    farmer_id: getActiveFarmerId(),
                    category,
                    name,
                    quantity: 20,
                    unit: 'kg',
                    cost_per_unit: 0,
                    notes: `Recommended for ${cropName} (${stage})`
                })
            });
            if (res.ok) {
                setSavedMsg(`Added ${name} to Inventory`);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card">
                <h3 style={{ marginBottom: '8px' }}>Recommended Inputs</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '16px' }}>
                    {loading ? 'Loading stage advisory...' : `For ${cropName} at ${stage} stage: ${inp?.action_header || ''}`}
                </p>
                {inp?.spoken_advice && (
                    <div style={{ padding: '12px', backgroundColor: '#F1F8E9', borderRadius: '8px', marginBottom: '16px', fontSize: '0.9rem' }}>
                        {inp.spoken_advice}
                    </div>
                )}
                {savedMsg && (
                    <div style={{ padding: '10px', backgroundColor: '#E8F5E9', color: '#2E7D32', borderRadius: '8px', marginBottom: '12px', fontSize: '0.85rem', fontWeight: '600' }}>
                        {savedMsg}
                    </div>
                )}

                <InputCard
                    type="Fertilizer / Chemical"
                    name={inp?.action_header || 'Balanced Stage Nutrition'}
                    qty={inp?.chemical_dosage || 'As per crop stage chart'}
                    timing={inp?.safety_warning || 'Apply in calm morning hours'}
                    cost="Guided"
                    onAdd={() => handleAddToInventory(inp?.chemical_dosage || 'Urea (Neem Coated)', 'Fertilizers')}
                />
                {inp?.organic_alternative && (
                    <InputCard
                        type="Organic Alternative"
                        name={inp.organic_alternative}
                        qty="Standard bio dosage"
                        timing="Low-cost organic option"
                        cost="Eco"
                        onAdd={() => handleAddToInventory(inp.organic_alternative, 'Fertilizers')}
                    />
                )}
            </div>
        </div>
    );
};

const InputCard = ({ type, name, qty, timing, cost, onAdd }) => (
    <div style={{
        border: '1px solid var(--color-border)',
        borderRadius: '12px',
        padding: '12px',
        marginBottom: '12px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px'
    }}>
        <div>
            <div style={{ fontSize: '0.8rem', color: type.includes('Fertilizer') ? '#F57F17' : '#2E7D32', fontWeight: 'bold', marginBottom: '2px' }}>
                {type.toUpperCase()}
            </div>
            <div style={{ fontWeight: '600', marginBottom: '4px' }}>{name}</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{qty} • {timing}</div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontWeight: 'bold' }}>{cost}</div>
            <button
                onClick={onAdd}
                style={{
                    marginTop: '4px',
                    padding: '6px 10px',
                    fontSize: '0.8rem',
                    backgroundColor: 'var(--color-bg-beige)',
                    color: 'var(--color-text-dark)',
                    borderRadius: '6px',
                    border: '1px solid var(--color-border)',
                    cursor: 'pointer',
                    fontWeight: '600'
                }}>
                Add to Stock
            </button>
        </div>
    </div>
);

export default FarmingStage;
