import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Droplet, Sprout, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import { formatLabel, localizeCrop, localizeStage } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';
import BotanicalGlyph from '../components/krishi/BotanicalGlyph';
import CycleTicks from '../components/krishi/CycleTicks';
import SeasonLifecycleDial from '../components/krishi/SeasonLifecycleDial';
import ConfirmSheet from '../components/krishi/ConfirmSheet';
import AnimatedTabs from '../components/ui/AnimatedTabs';

const STAGE_SEQUENCE = [
    'sowing',
    'germination',
    'vegetative',
    'flowering',
    'fruiting',
    'ripening',
    'harvest_ready',
];

const mapBackendCrop = (crop) => {
    const id = crop.active_crop_id || crop._id;
    const rawName = crop.crop_name || 'Crop';
    const hs = (crop.health_status || 'healthy').toLowerCase();
    const isCritical = hs === 'critical';
    const isAttention = hs === 'needs_attention' || hs === 'needs attention';
    const statusLabel = isCritical ? 'Critical' : isAttention ? 'Needs Attention' : 'Healthy';
    const stageKey = (crop.current_stage || 'vegetative').toLowerCase();
    const stageIdx = Math.max(0, STAGE_SEQUENCE.indexOf(stageKey));
    const dayEstimate = Math.min(120, Math.max(10, (stageIdx + 1) * 18));

    return {
        id,
        name: formatLabel(rawName),
        acres: crop.area_acres ?? 1,
        status: statusLabel,
        tone: (isCritical || isAttention) ? 'warn' : 'ok',
        stageKey,
        stageName: formatLabel(stageKey),
        day: dayEstimate,
        totalDays: 120,
        score: crop.health_score ?? null,
        lastWatered: crop.last_watered ? String(crop.last_watered).slice(0, 10) : null,
        notes: crop.notes || '',
    };
};

const ActiveCrops = () => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const farmerId = getActiveFarmerId();
    const [activeFilter, setActiveFilter] = useState('All');
    const [crops, setCrops] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [pendingAction, setPendingAction] = useState(null);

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

    const executeConfirmedAction = async () => {
        if (!pendingAction) return;
        const { kind, crop } = pendingAction;
        setBusyId(crop.id);
        try {
            if (kind === 'water') {
                const res = await apiFetch(`/crops/water/${encodeURIComponent(crop.id)}`, { method: 'POST' });
                if (!res.ok) throw new Error('Could not log irrigation');
                toast.success(`${localizeCrop(crop.name, language)} — irrigation logged`);
            } else if (kind === 'fertilize') {
                const res = await apiFetch(`/crops/fertilize/${encodeURIComponent(crop.id)}`, { method: 'POST' });
                if (!res.ok) throw new Error('Could not log fertilizer');
                toast.success(`${localizeCrop(crop.name, language)} — fertilizer logged`);
            } else if (kind === 'advance') {
                const idx = STAGE_SEQUENCE.indexOf(crop.stageKey);
                if (idx < 0 || idx >= STAGE_SEQUENCE.length - 1) return;
                const nextStage = STAGE_SEQUENCE[idx + 1];
                const res = await apiFetch(`/crops/update/${encodeURIComponent(crop.id)}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ current_stage: nextStage }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(payload.detail || 'Could not update crop stage');
                toast.success(`${localizeCrop(crop.name, language)} → ${localizeStage(nextStage, language)}`);
            }
            await fetchCrops();
        } catch (err) {
            toast.error(err.message || 'Update failed');
        } finally {
            setBusyId(null);
            setPendingAction(null);
        }
    };

    const filteredList = crops.filter((c) => {
        if (activeFilter === 'All') return true;
        if (activeFilter === 'Attention') return c.tone === 'warn';
        return c.status === activeFilter;
    });

    const getConfirmCopy = () => {
        if (!pendingAction) return { title: '', body: '' };
        const { kind, crop } = pendingAction;
        const displayCrop = localizeCrop(crop.name, language);
        if (kind === 'water') return { title: t('confirmSaveTitle'), body: `${t('cropWaterBtn')} — ${displayCrop}?` };
        if (kind === 'fertilize') return { title: t('confirmSaveTitle'), body: `${t('cropFertBtn')} — ${displayCrop}?` };
        const idx = STAGE_SEQUENCE.indexOf(crop.stageKey);
        const nextStage = STAGE_SEQUENCE[idx + 1] || crop.stageKey;
        return { title: t('confirmSaveTitle'), body: `${displayCrop}: ${localizeStage(crop.stageKey, language)} → ${localizeStage(nextStage, language)}?` };
    };

    const confirmCopy = getConfirmCopy();

    return (
        <div className="km-page-pad fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.25rem)', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>
                        {t('standingCrops')}
                    </h1>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                        {t('dayCycle')}
                    </p>
                </div>
                <button type="button" className="km-btn-primary" onClick={() => navigate('/farm-management/planning')}>
                    <Plus size={16} /> {t('planningStage')}
                </button>
            </div>

            <AnimatedTabs
                layoutId="active-crops-filter"
                activeTab={activeFilter}
                onChange={setActiveFilter}
                tabs={[
                    { id: 'All', label: `${t('viewAll')} (${crops.length})` },
                    { id: 'Healthy', label: t('healthy') },
                    { id: 'Attention', label: t('needsWatch') },
                ]}
            />

            <div className="km-strip-list">
                {loading && (
                    <div style={{ padding: '20px 6px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div className="km-skeleton" style={{ width: '65%' }} />
                        <div className="km-skeleton" style={{ width: '42%' }} />
                    </div>
                )}

                {!loading && filteredList.length === 0 && (
                    <div style={{ padding: '26px 6px', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                        {t('noCropsYet')}
                    </div>
                )}

                {!loading && filteredList.map((crop, idx) => {
                    const isBusy = busyId === crop.id;
                    const canAdvance = STAGE_SEQUENCE.indexOf(crop.stageKey) < STAGE_SEQUENCE.length - 1;
                    return (
                        <div key={crop.id} className="km-strip-row" style={{ padding: '18px 8px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '50px minmax(0, 1fr) auto', gap: '16px', alignItems: 'center' }}>
                                <BotanicalGlyph name={crop.name} stage={crop.stageKey} status={crop.tone} index={idx} size={48} />

                                <div style={{ minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                                        <span style={{ fontSize: '1.12rem', fontWeight: 800 }}>{localizeCrop(crop.name, language)}</span>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--km-ink-muted)' }}>
                                            {crop.acres} {t('acre')}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--km-ink-secondary)', marginBottom: '8px' }}>
                                        {localizeStage(crop.stageKey, language)}
                                        {crop.score !== null && ` · ${t('cropScore')} ${crop.score}/100`}
                                        {crop.lastWatered && ` · ${t('cropWatered')} ${crop.lastWatered}`}
                                    </div>
                                    <CycleTicks value={crop.day} max={crop.totalDays} tone={crop.tone} />
                                    {crop.notes && (
                                        <div style={{ fontSize: '0.8rem', color: 'var(--km-ink-secondary)', marginTop: '6px' }}>{crop.notes}</div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                    <SeasonLifecycleDial stageKey={crop.stageKey} day={crop.day} totalDays={crop.totalDays} tone={crop.tone} size={62} />
                                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: crop.tone === 'warn' ? 'var(--km-clay-700)' : 'var(--km-leaf-800)' }}>
                                        {crop.tone === 'warn' ? t('needsWatch') : t('healthy')}
                                    </div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px', paddingLeft: '66px' }}>
                                <button type="button" className="km-btn-secondary" disabled={isBusy} onClick={() => setPendingAction({ kind: 'water', crop })}>
                                    <Droplet size={14} /> {t('cropWaterBtn')}
                                </button>
                                <button type="button" className="km-btn-secondary" disabled={isBusy} onClick={() => setPendingAction({ kind: 'fertilize', crop })}>
                                    <Sprout size={14} /> {t('cropFertBtn')}
                                </button>
                                {canAdvance && (
                                    <button type="button" className="km-btn-brass" disabled={isBusy} onClick={() => setPendingAction({ kind: 'advance', crop })}>
                                        {t('cropNextStage')} <ArrowRight size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <ConfirmSheet
                open={Boolean(pendingAction)}
                title={confirmCopy.title}
                body={confirmCopy.body}
                confirmLabel={t('confirm')}
                cancelLabel={t('cancel')}
                busy={Boolean(busyId)}
                onConfirm={executeConfirmedAction}
                onClose={() => setPendingAction(null)}
            />
        </div>
    );
};

export default ActiveCrops;
