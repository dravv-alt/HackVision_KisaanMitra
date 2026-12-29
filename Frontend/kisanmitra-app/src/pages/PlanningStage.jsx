import React, { useState } from 'react';
import { ArrowLeft, Check, Sprout, TrendingUp, ShieldCheck, CloudRain } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MapComponent from '../components/MapComponent';
import BorderBeam from '../components/ui/BorderBeam';
import CircularProgress from '../components/ui/CircularProgress';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import '../styles/global.css';

const SOIL_MAP = {
    'Black Soil': 'black',
    'Red Soil': 'red',
    'Alluvial Soil': 'alluvial',
    black: 'black',
    red: 'red',
    alluvial: 'alluvial'
};

const toAcres = (area, unit) => {
    const num = Number(area) || 2;
    if (unit === 'hectare') return Number((num * 2.471).toFixed(2));
    if (unit === 'bigha') return Number((num * 0.62).toFixed(2));
    return num;
};

const CropCard = ({ crop, recommended, onSelect }) => {
    const scoreMatch = String(crop.season || '').match(/Score\s+(\d+)/i);
    const scoreValue = scoreMatch ? Number(scoreMatch[1]) : 85;
    const inner = (
        <div style={{ padding: '20px', position: 'relative' }}>
            {recommended && (
                <div style={{ marginBottom: '10px' }}>
                    <span className="km-badge km-badge-green">Best Choice</span>
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '1.22rem', fontWeight: 800, margin: '0 0 4px 0', color: 'var(--km-ink)' }}>{crop.name}</h3>
                    <p style={{ color: 'var(--km-ink-secondary)', fontSize: '0.88rem', margin: 0 }}>
                        {typeof crop.duration === 'number' || /^\d+$/.test(String(crop.duration).trim())
                            ? `${crop.duration} days`
                            : crop.duration} • {crop.season}
                    </p>
                </div>
                <CircularProgress
                    value={scoreValue}
                    max={100}
                    size={58}
                    strokeWidth={5}
                    color={recommended ? 'var(--km-neem-700)' : 'var(--km-marigold-600)'}
                    label={`${scoreValue}`}
                    sublabel="Score"
                />
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
                <span className="km-badge km-badge-green">
                    <TrendingUp size={12} /> High Demand
                </span>
                <span className="km-badge km-badge-marigold">
                    <ShieldCheck size={12} /> {crop.profit} Profit
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.86rem', color: 'var(--km-ink-secondary)', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CloudRain size={15} /> Suitable Weather
                </div>
                <div>Soil: {crop.soil}</div>
            </div>

            <button
                type="button"
                onClick={() => onSelect && onSelect(crop)}
                className="km-btn-primary"
                style={{ width: '100%', padding: '12px' }}
            >
                Select {crop.name} <Check size={17} />
            </button>
        </div>
    );

    if (recommended) {
        return (
            <BorderBeam radius={20} colorFrom="#2F6F3E" colorTo="#E59C0B" style={{ marginBottom: '18px' }}>
                {inner}
            </BorderBeam>
        );
    }

    return (
        <div className="card" style={{ padding: 0, marginBottom: '16px', overflow: 'hidden' }}>
            {inner}
        </div>
    );
};

const PlanningStage = () => {
    const navigate = useNavigate();
    const farmerId = getActiveFarmerId();
    const [step, setStep] = useState(1); // 1: Input Details, 2: Recommendations
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [planOutput, setPlanOutput] = useState(null);

    const [formData, setFormData] = useState({
        area: '5',
        unit: 'acre',
        soil: 'Black Soil',
        season: 'Rabi'
    });

    const handleNext = async () => {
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
                    land_size_acres: toAcres(formData.area, formData.unit)
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.detail || 'Planning recommendations failed');
            }
            setPlanOutput(data);
            setStep(2);
        } catch (err) {
            console.error('Pre-seeding call failed:', err);
            setErrorMsg(err.message || 'Could not load live recommendations.');
            setPlanOutput(null);
            setStep(2);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ paddingBottom: '80px' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 2px 0' }}>
                        {step === 1 ? 'Planning: Farm Details' : 'Recommended Crops'}
                    </h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                        {step === 1 ? 'Share your land, soil & season for tailored crop recommendations.' : 'Ranked by soil suitability, season fit & market demand.'}
                    </p>
                </div>
                {step === 2 && (
                    <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="km-btn-secondary"
                    >
                        <ArrowLeft size={16} /> Edit Details
                    </button>
                )}
            </div>

            {step === 1 ? (
                <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                    <div className="card">
                        <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Enter Details</h3>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Farm Size</label>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    type="number"
                                    placeholder="e.g. 5"
                                    value={formData.area}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid #ccc',
                                        fontSize: '1rem'
                                    }}
                                />
                                <select
                                    value={formData.unit}
                                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                    style={{
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid #ccc',
                                        backgroundColor: 'white',
                                        fontSize: '1rem'
                                    }}
                                >
                                    <option value="acre">Acre</option>
                                    <option value="bigha">Bigha</option>
                                    <option value="hectare">Hectare</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Soil Type</label>
                            <select
                                value={formData.soil}
                                onChange={(e) => setFormData({ ...formData, soil: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '8px',
                                    border: '1px solid #ccc',
                                    backgroundColor: 'white',
                                    fontSize: '1rem'
                                }}
                            >
                                <option value="Black Soil">Black Soil (Kali Mitti)</option>
                                <option value="Red Soil">Red Soil (Lal Mitti)</option>
                                <option value="Alluvial Soil">Alluvial Soil (Jalodh Mitti)</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Season</label>
                            <select
                                value={formData.season}
                                onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '8px',
                                    border: '1px solid #ccc',
                                    backgroundColor: 'white',
                                    fontSize: '1rem'
                                }}
                            >
                                <option value="Rabi">Rabi (Winter)</option>
                                <option value="Kharif">Kharif (Monsoon)</option>
                                <option value="Zaid">Zaid (Summer)</option>
                            </select>
                        </div>

                        <button
                            onClick={handleNext}
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '14px',
                                backgroundColor: 'var(--color-primary-green)',
                                color: 'white',
                                borderRadius: '8px',
                                fontWeight: 'bold',
                                fontSize: '1rem',
                                cursor: loading ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {loading ? 'Analyzing Soil & Weather...' : 'Find Best Crops'}
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                    <div className="card" style={{ padding: '0', overflow: 'hidden', marginBottom: '24px', border: '1px solid var(--color-border)' }}>
                        <MapComponent
                            lat={30.90}
                            lon={75.85}
                            height="180px"
                            zoom={13}
                            markers={[
                                { lat: 30.90, lon: 75.85, popupText: "Your Farm Location" }
                            ]}
                        />
                        <div style={{ padding: '8px 16px', background: '#F1F8E9', color: '#33691E', fontSize: '0.9rem', fontWeight: '500' }}>
                            {planOutput?.header || `Soil Analysis for ${formData.area || 5} ${formData.unit}`}
                            {planOutput?.weather_summary ? ` • ${planOutput.weather_summary}` : ''}
                        </div>
                    </div>

                    {errorMsg && (
                        <div style={{ marginBottom: '16px', padding: '10px 12px', borderRadius: '10px', backgroundColor: '#FDF2D6', color: '#92400E', fontSize: '0.9rem' }}>
                            {errorMsg} (Showing fallback suggestions)
                        </div>
                    )}

                    <p style={{ marginBottom: '16px', color: 'var(--color-text-muted)' }}>
                        Based on <strong>{formData.area || 5} {formData.unit}</strong> of <strong>{formData.soil}</strong> in <strong>{formData.season}</strong> season.
                    </p>

                    {(planOutput?.crop_cards?.length > 0 ? planOutput.crop_cards : [
                        { crop_name: 'Wheat (Sharbati)', score: 92, profit_level: 'High', reasons: ['Suitable soil and rabi season'], risks: [], sowing_window_hint: '120 days' },
                        { crop_name: 'Mustard', score: 84, profit_level: 'Medium-High', reasons: ['Low water requirement'], risks: [], sowing_window_hint: '100 days' },
                        { crop_name: 'Chickpea (Chana)', score: 80, profit_level: 'Medium', reasons: ['Nitrogen fixing rabi pulse'], risks: [], sowing_window_hint: '110 days' }
                    ]).map((card, idx) => (
                        <CropCard
                            key={card.crop_name || idx}
                            recommended={idx === 0}
                            onSelect={(c) => navigate(`/farm-management/farming?crop=${encodeURIComponent(c.name)}`)}
                            crop={{
                                name: card.crop_name_hi ? `${card.crop_name} (${card.crop_name_hi})` : card.crop_name,
                                duration: card.sowing_window_hint || card.crop_requirements?.duration_days || 110,
                                season: `${formData.season} • Score ${Math.round(card.score || 85)}`,
                                profit: card.profit_level ? String(card.profit_level).toUpperCase() : 'HIGH',
                                soil: `${formData.soil}${card.reasons?.[0] ? ` • ${card.reasons[0]}` : ''}`
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default PlanningStage;
