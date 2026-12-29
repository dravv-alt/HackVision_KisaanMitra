import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Home,
    Filter,
    Plus,
    MapPin,
    CheckCircle,
    AlertTriangle,
    Eye,
    Droplet,
    Sprout,
    Bug,
    Thermometer
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import CircularProgress from '../components/ui/CircularProgress';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import '../styles/global.css';

const STAGE_SEQUENCE = [
    'sowing',
    'germination',
    'vegetative',
    'flowering',
    'fruiting',
    'ripening',
    'harvest_ready'
];

const CROP_IMAGES = {
    wheat: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBoYVt76YGAwzGDCdp05ZWqspBkvj9bB65I7_PbNK6FkL_r5Z9Q8A3zYJOnaRTWAtK4qybhNoLAUuMAuFPiG9aqezeAvojli4gX0gIp2hS1oKj6Mi8re-Ufafqr1uxG7kaE4IOStlak6ofrmflcI90SpB1GQSCBpNUL25WdD9WjdK2Wuh_D07C9G8_eW7EUo_qvAH4hKNL45UQSvM09drK23GtPNaeeGRI-epSr84jBUBMtpYVXd7eHl2DK0FLYkE-v5Jrc7o4MxHw',
    mustard: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDAUqi3mLg4DAMwknkr0iM0SYuQ92brczfaUA1sbXn-Ht2BidsM_VZ3VdfBHHcZMjUpHAmmxrs-JkRmHCbtqJKqH1EyhigfKgpuSazlIH3ROjdXjVkkg5V0UOEvnNxLn3XGrXB2WxStLsF8tZv-pkFs10K8066DcRqingwUB3XxnSmjPZgw9G7GWNqO9R6rdPQ68B3NuQPKJ_DyTPFjYVvIXYGsnXE-9SX7na42ovkr2v2A2o5K8lJ90ekPlYAADEtX3O-RN-rTmVI',
    potato: 'https://lh3.googleusercontent.com/aida-public/AB6AXuANYd9vcorDdOrLZPp_Xha2SMKt-DKanRtXBEorOME_NmnQhilnqmNXr6hu_zeyMMyqZ14pARI5F65Kx8JdN7gdbLlhk4vQtaoxITFZNHEPpl9LA9NAW2uMvvxQ_81UHU2FcA8MhvN2KU-QWnyp4_v_WGZoC5q-itS-GDmw9rnTlYDuFHjaBh6Iy8v3Yf_LFzPo1b-GWWQyiRyH6Fbp3PDZWmJVoMuhNG2Ew-SjvKiidsDXM30A6Ao6NL_c1FJk0Qo3dG_hi5GAlfY',
    chickpea: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCcn0uhLmHMd8Bl2F987Hz9d8GBmA7N9Vn6i3tMHmZd-MKH1zuQJmUVyNqFr8F8CQ8c-NlUKBdM2mVCEbOpVErcArmdsx2v7_Rz_fZND8Rx_9NOOJIx412M4yWLf7Py0WzK98S99CuYVawRgspzfSaOCfdYC0p5GZ2ye_8lWkcPdrP774nuXvf89wazlWssf4uQWkO0YEqzszYroWPqAI4dSSweWQ_zukDhWWYNedcwyVYEPQneA4TRAthWQYWOgJJkz-iip0R1pPw',
    onion: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCjjkkhPkkT63cYZ83eRfboEhYylKaXvH_dYV9H_0Qf7ooXXGQw66N5xaxj8SIZWR2uJe_oPVTknZdxRB1eypHJrA3JzpjPdl5Cl8xISyGOAuNxcI1nayzVx0-jX-7Kf1AmJCwjCbovHL30RxWKzCwwLfOYEp0N8h_ZREI0SG8QojMywV_I5alPuI1_XKl29-nZEqXc963MZ1o2NsUcPso2NZKzrrN6BaW4o5U1yw6UUP9qoYFmuTlDKq9DxrucDq0S2Jw2t2MMlj0'
};

const FALLBACK_CROPS = [
    {
        id: 'sample-wheat',
        image: CROP_IMAGES.wheat,
        name: 'Wheat (Rabi)',
        acres: '5 Acres',
        status: 'Healthy',
        statusColor: 'green',
        stageKey: 'vegetative',
        stageName: 'Tillering Stage',
        day: '45',
        totalDays: '120',
        actionIcon: Droplet,
        actionIconColor: 'var(--color-accent-ochre)',
        actionTitle: 'Next Action',
        actionDesc: 'Irrigation required tomorrow morning.'
    },
    {
        id: 'sample-mustard',
        image: CROP_IMAGES.mustard,
        name: 'Mustard',
        acres: '2.5 Acres',
        status: 'Needs Attention',
        statusIcon: AlertTriangle,
        statusColor: 'orange',
        stageKey: 'flowering',
        stageName: 'Flowering Stage',
        day: '65',
        totalDays: '110',
        actionIcon: Bug,
        actionIconColor: '#D9724C',
        actionTitle: 'Next Action',
        actionDesc: 'Check for Aphids infestation immediately.'
    }
];

const formatStageLabel = (stage = 'vegetative') =>
    stage.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const mapBackendCrop = (crop) => {
    const id = crop.active_crop_id || crop._id;
    const rawName = crop.crop_name || 'Crop';
    const lowerName = rawName.toLowerCase();
    const imgKey = Object.keys(CROP_IMAGES).find((k) => lowerName.includes(k)) || 'wheat';
    const hs = (crop.health_status || 'healthy').toLowerCase();
    const isCritical = hs === 'critical';
    const isAttention = hs === 'needs_attention' || hs === 'needs attention';
    const statusLabel = isCritical ? 'Critical' : isAttention ? 'Needs Attention' : 'Healthy';
    const stageKey = (crop.current_stage || 'vegetative').toLowerCase();
    const stageIdx = Math.max(0, STAGE_SEQUENCE.indexOf(stageKey));
    const dayEstimate = Math.min(120, Math.max(10, (stageIdx + 1) * 18));

    return {
        id,
        isLive: true,
        image: CROP_IMAGES[imgKey],
        name: rawName,
        acres: `${crop.area_acres ?? 1} Acres`,
        status: statusLabel,
        statusColor: isCritical ? 'red' : isAttention ? 'orange' : 'green',
        statusIcon: (isCritical || isAttention) ? AlertTriangle : CheckCircle,
        stageKey,
        stageName: formatStageLabel(stageKey),
        day: String(dayEstimate),
        totalDays: '120',
        actionIcon: isCritical ? Droplet : Sprout,
        actionIconColor: isCritical ? '#D9724C' : 'var(--color-primary-green)',
        actionTitle: 'Health & Care',
        actionDesc: crop.notes || `Score: ${crop.health_score ?? 85}/100 • Last watered: ${crop.last_watered ? String(crop.last_watered).slice(0, 10) : 'Recently'}`
    };
};

const ActiveCrops = () => {
    const navigate = useNavigate();
    const farmerId = getActiveFarmerId();
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilter, setActiveFilter] = useState('All');
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    const fetchCrops = async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/crops/active/${farmerId}`);
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data.crops) ? data.crops : [];
                setCrops(list.map(mapBackendCrop));
            }
        } catch (err) {
            console.error('Failed to fetch active crops:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCrops();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [farmerId]);

    const handleAddCrop = () => {
        navigate('/farm-management/planning');
    };

    const handleWaterCrop = async (cropId) => {
        setBusyId(cropId);
        try {
            const res = await apiFetch(`/crops/water/${encodeURIComponent(cropId)}`, { method: 'POST' });
            if (res.ok) await fetchCrops();
        } finally {
            setBusyId(null);
        }
    };

    const handleFertilizeCrop = async (cropId) => {
        setBusyId(cropId);
        try {
            const res = await apiFetch(`/crops/fertilize/${encodeURIComponent(cropId)}`, { method: 'POST' });
            if (res.ok) await fetchCrops();
        } finally {
            setBusyId(null);
        }
    };

    const handleAdvanceStage = async (crop) => {
        const idx = STAGE_SEQUENCE.indexOf(crop.stageKey);
        if (idx < 0 || idx >= STAGE_SEQUENCE.length - 1) return;
        const nextStage = STAGE_SEQUENCE[idx + 1];
        setBusyId(crop.id);
        try {
            const res = await apiFetch(`/crops/update/${encodeURIComponent(crop.id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ current_stage: nextStage })
            });
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(payload.detail || 'Could not update crop stage');
            }
            toast.success(`${crop.name} moved to ${nextStage.replace(/_/g, ' ')}`);
            await fetchCrops();
        } catch (err) {
            toast.error(err.message || 'Stage update failed');
        } finally {
            setBusyId(null);
        }
    };

    const displayList = crops.length > 0 ? crops : (!loading ? FALLBACK_CROPS : []);
    const filteredList = displayList.filter((c) => {
        if (activeFilter === 'All') return true;
        if (activeFilter === 'Thirsty') return c.status === 'Thirsty' || c.status === 'Critical';
        return c.status === activeFilter;
    });

    return (
        <div className="fade-in">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--km-ink-muted)', fontSize: '0.86rem', marginBottom: '6px' }}>
                            <Home size={15} /> / <Link to="/dashboard" style={{ fontWeight: 600, color: 'var(--km-neem-700)' }}>Dashboard</Link> / <span style={{ fontWeight: 600, color: 'var(--km-ink)' }}>Active Crops</span>
                        </div>
                        <h2 style={{ fontSize: '2rem', fontWeight: '900', margin: 0, color: 'var(--color-text-dark)' }}>Active Crops</h2>
                        <p style={{ fontSize: '1.1rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>Monitor growth stages and upcoming tasks.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={() => setShowFilters((current) => !current)} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 16px',
                            backgroundColor: 'white',
                            border: '1px solid var(--color-border)',
                            borderRadius: '12px',
                            fontWeight: '600',
                            color: 'var(--color-text-dark)'
                        }}>
                            <Filter size={18} /> Filter
                        </button>
                        <button onClick={handleAddCrop} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 20px',
                            backgroundColor: 'var(--color-primary-green)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            fontWeight: '600',
                            boxShadow: '0 4px 12px rgba(76, 175, 80, 0.3)'
                        }}>
                            <Plus size={18} /> Add New Crop
                        </button>
                    </div>
                </div>

                {showFilters && (
                    <div>
                        <AnimatedTabs
                            layoutId="active-crops-filter"
                            activeTab={activeFilter}
                            onChange={setActiveFilter}
                            tabs={[
                                { id: 'All', label: 'All' },
                                { id: 'Healthy', label: 'Healthy' },
                                { id: 'Needs Attention', label: 'Needs Attention' },
                                { id: 'Thirsty', label: 'Thirsty' },
                            ]}
                        />
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '32px' }}>
                    {loading && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>
                            Loading your active crops...
                        </div>
                    )}
                    {!loading && filteredList.length === 0 && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>
                            No crops matching "{activeFilter}".
                        </div>
                    )}
                    {filteredList.map((crop) => (
                        <CropCard
                            key={crop.id}
                            {...crop}
                            busy={busyId === crop.id}
                            onWater={() => crop.isLive && handleWaterCrop(crop.id)}
                            onFertilize={() => crop.isLive && handleFertilizeCrop(crop.id)}
                            onAdvanceStage={() => crop.isLive && handleAdvanceStage(crop)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

const CropCard = ({
    image, name, acres, status, statusIcon = CheckCircle,
    stageName, stageKey, day, totalDays,
    actionIcon, actionIconColor, actionTitle, actionDesc,
    isLive, busy, onWater, onFertilize, onAdvanceStage
}) => {
    const StatusIcon = statusIcon;
    const ActionIcon = actionIcon;
    const navigate = useNavigate();
    const progress = (parseInt(day, 10) / parseInt(totalDays, 10)) * 100;

    // Custom override for specific statuses from design
    const isAlert = status === "Needs Attention" || status === "Thirsty";
    const badgeStyle = isAlert
        ? { backgroundColor: 'rgba(217, 108, 76, 0.9)', color: 'white', backdropFilter: 'blur(4px)' }
        : { backgroundColor: 'rgba(76, 175, 80, 0.9)', color: 'white', backdropFilter: 'blur(4px)' };

    return (
        <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Image Header */}
            <div style={{ height: '200px', position: 'relative' }}>
                <img src={image} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)' }}></div>

                <div style={{ position: 'absolute', bottom: '16px', left: '16px', color: 'white' }}>
                    <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>{name}</h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.9rem', opacity: 0.92, display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={14} /> {acres}
                    </p>
                </div>

                <div style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    ...badgeStyle
                }}>
                    <StatusIcon size={14} /> {status}
                </div>
            </div>

            {/* Content */}
            <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <CircularProgress
                        value={parseInt(day, 10) || 0}
                        max={parseInt(totalDays, 10) || 120}
                        size={64}
                        strokeWidth={6}
                        color={isAlert ? 'var(--km-marigold-600)' : 'var(--km-neem-700)'}
                        label={`${Math.round(progress)}%`}
                    />
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '0.78rem', fontWeight: 700 }}>
                            <span style={{ color: 'var(--km-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Growth Stage</span>
                            <span style={{ color: 'var(--km-neem-700)' }}>Day {day} of {totalDays}</span>
                        </div>
                        <div style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: '8px', color: 'var(--km-ink)' }}>{stageName}</div>
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--km-surface-muted)', borderRadius: '999px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, progress)}%`, height: '100%', borderRadius: '999px', backgroundColor: isAlert ? 'var(--km-marigold-600)' : 'var(--km-neem-700)' }}></div>
                        </div>
                    </div>
                </div>

                <div style={{
                    backgroundColor: 'white',
                    padding: '16px',
                    borderRadius: '12px',
                    border: '1px solid var(--color-border)',
                    marginBottom: '24px',
                    display: 'flex',
                    alignItems: 'start',
                    gap: '12px'
                }}>
                    <div style={{
                        padding: '10px',
                        backgroundColor: `${actionIconColor}20`,
                        borderRadius: '8px',
                        color: actionIconColor
                    }}>
                        <ActionIcon size={20} />
                    </div>
                    <div>
                        <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold', margin: 0 }}>{actionTitle}</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '4px 0 0 0' }}>{actionDesc}</p>
                    </div>
                </div>

                {isLive && (
                    <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                        <button
                            disabled={busy}
                            onClick={onWater}
                            style={{ flex: 1, padding: '8px 10px', backgroundColor: '#E3F2FD', color: '#1565C0', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '0.85rem' }}
                        >
                            Log Water
                        </button>
                        <button
                            disabled={busy}
                            onClick={onFertilize}
                            style={{ flex: 1, padding: '8px 10px', backgroundColor: '#FFF3E0', color: '#E65100', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '0.85rem' }}
                        >
                            Log Fertilizer
                        </button>
                        {stageKey && stageKey !== 'harvest_ready' && (
                            <button
                                disabled={busy}
                                onClick={onAdvanceStage}
                                style={{ flex: 1, padding: '8px 10px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '0.85rem' }}
                            >
                                Next Stage →
                            </button>
                        )}
                    </div>
                )}

                <div style={{ marginTop: isLive ? '0' : 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <button onClick={() => navigate(`/farm-management/farming?crop=${encodeURIComponent(name)}`)} style={{
                        padding: '12px',
                        backgroundColor: 'white',
                        border: '1px solid var(--color-border)',
                        borderRadius: '12px',
                        fontWeight: '600',
                        color: 'var(--color-text-dark)',
                        cursor: 'pointer'
                    }}>Details</button>
                    <button onClick={() => navigate(`/farm-management/farming?crop=${encodeURIComponent(name)}&tab=log`)} style={{
                        padding: '12px',
                        backgroundColor: 'var(--color-primary-green)',
                        borderRadius: '12px',
                        fontWeight: '600',
                        color: 'white',
                        border: 'none',
                        cursor: 'pointer'
                    }}>Crop Advisory</button>
                </div>
            </div>
        </div>
    );
};

export default ActiveCrops;
