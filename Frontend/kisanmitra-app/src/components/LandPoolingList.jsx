import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Plus, MapPin, Leaf, Truck, Store, Settings, ArrowRight, Wheat, ArrowLeft } from 'lucide-react';
import MapComponent from './MapComponent';
import ContourDivider from './krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';
import { localizeCrop, localizeStage, localizeStatus } from '../utils/formatters';

const FALLBACK_POOLS = [
    {
        id: 'sample-1',
        name: 'Village Wheat Cooperative',
        location: 'Ludhiana North, Punjab',
        totalLand: '45 Acres',
        landSizeAcres: 45,
        crop: 'Wheat',
        cropPreference: 'Wheat',
        tag: 'Active',
        currentStage: 'formation',
        status: 'open',
        joinedCount: 8,
        benefit: 'Bulk Buyer Targeted',
        benefitIcon: Truck,
    },
    {
        id: 'sample-2',
        name: 'Organic Veggies Collective',
        location: 'Samrala, Punjab',
        totalLand: '12 Acres',
        landSizeAcres: 12,
        crop: 'Mixed Veg',
        cropPreference: 'Vegetables',
        tag: 'Filling Fast',
        currentStage: 'aggregation',
        status: 'open',
        joinedCount: 5,
        benefit: 'Direct Retail Access',
        benefitIcon: Store,
    },
    {
        id: 'sample-3',
        name: 'Paddy Field Alliance',
        location: 'Khanna District',
        totalLand: '85 Acres',
        landSizeAcres: 85,
        crop: 'Rice',
        cropPreference: 'Rice',
        tag: 'New',
        currentStage: 'negotiation',
        status: 'open',
        joinedCount: 12,
        benefit: 'Shared Machinery',
        benefitIcon: Settings,
    },
];

const LandPoolingList = ({ pools = [], onSelectPool, onBack }) => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilter, setActiveFilter] = useState('All');

    const normalizedPools = pools.length > 0
        ? pools.map((p, idx) => {
            const crop = p.cropPreference || 'Mixed Crop';
            const district = p.district || 'Punjab';
            const status = (p.status || 'open').toLowerCase();
            return {
                ...p,
                id: p.requestId || `pool-${idx}`,
                requestId: p.requestId,
                name: p.name || `${crop} Collective (${district})`,
                location: district,
                totalLand: `${p.landSizeAcres || 0} Acres`,
                crop,
                tag: status === 'matched' ? 'Matched' : (p.currentStage || status),
                benefit: status === 'matched' ? 'Active Collective' : 'Open for Pooling',
                benefitIcon: status === 'matched' ? Store : Truck,
            };
        })
        : FALLBACK_POOLS;

    const filterOptions = [
        { key: 'All', label: t('lpFilterAll') },
        { key: 'Wheat', label: t('optWheat') },
        { key: 'Rice', label: t('optRice') },
        { key: 'Veg', label: 'Veg' },
        { key: 'Punjab', label: 'Punjab' },
        { key: 'Maharashtra', label: 'Maharashtra' },
    ];

    const visiblePools = normalizedPools.filter((pool) => {
        if (activeFilter === 'All') return true;
        const f = activeFilter.toLowerCase();
        return (
            (pool.crop || '').toLowerCase().includes(f) ||
            (pool.location || '').toLowerCase().includes(f)
        );
    });

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '40px' }}>
            {/* Header / Toolbar */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                <div>
                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            className="km-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', marginBottom: '10px' }}
                        >
                            <ArrowLeft size={14} /> {t('lpBackOverview')}
                        </button>
                    )}
                    <h2 style={{ fontSize: 'clamp(1.55rem, 2.6vw, 2.1rem)', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>{t('lpAvailableTitle')}</h2>
                    <p style={{ fontSize: '0.92rem', color: 'var(--km-ink-secondary)', margin: '6px 0 0 0', maxWidth: '580px' }}>{t('lpAvailableSub')}</p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" className="km-btn-secondary" onClick={() => setShowFilters((c) => !c)}>
                        <Filter size={15} /> {t('lpFilter')}
                    </button>
                    <button type="button" className="km-btn-primary" onClick={() => navigate('/collaborative/create-pool')}>
                        <Plus size={15} /> {t('lpCreateGroup')}
                    </button>
                </div>
            </div>

            {showFilters && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', padding: '12px 0', borderTop: '1px solid var(--km-border)', borderBottom: '1px solid var(--km-border)' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--km-ink-muted)', marginRight: '4px' }}>{t('lpQuickFilters')}</span>
                    {filterOptions.map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            onClick={() => setActiveFilter(opt.key)}
                            style={{
                                padding: '6px 13px',
                                borderRadius: '999px',
                                border: '1px solid var(--km-border-strong)',
                                background: activeFilter === opt.key ? '#1b1510' : 'rgba(252,248,240,0.55)',
                                color: activeFilter === opt.key ? '#f5b726' : 'var(--km-ink)',
                                cursor: 'pointer',
                                fontWeight: 700,
                                fontSize: '0.78rem',
                            }}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}

            {/* Map */}
            <div style={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid var(--km-border)' }}>
                <MapComponent
                    lat={30.9010}
                    lon={75.8573}
                    height="220px"
                    zoom={11}
                    markers={[
                        { lat: 30.91, lon: 75.85, popupText: visiblePools[0]?.name || 'Village Wheat Cooperative' },
                        { lat: 30.88, lon: 75.90, popupText: visiblePools[1]?.name || 'Organic Veggies Collective' },
                        { lat: 30.95, lon: 75.80, popupText: visiblePools[2]?.name || 'Paddy Field Alliance' },
                    ]}
                />
                <div style={{ padding: '8px 14px', background: 'rgba(252,248,240,0.72)', borderTop: '1px solid var(--km-border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--km-ink-secondary)', fontWeight: 600 }}>
                    <MapPin size={14} color="#2f6f3e" /> {t('lpShowing')} <span className="km-num">{visiblePools.length}</span> {t('lpPoolsCount')}
                </div>
            </div>

            <ContourDivider />

            {/* Black-loam ruled list of pools */}
            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '24px', margin: 0 }}>
                <div className="km-section-head">
                    <span>{t('lpAvailableTitle')}</span>
                    <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>{visiblePools.length}</span>
                </div>

                <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                    {visiblePools.map((pool) => (
                        <div
                            key={pool.id}
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'minmax(0, 1.4fr) repeat(2, minmax(90px, 0.6fr)) auto',
                                gap: '16px',
                                alignItems: 'center',
                                padding: '18px 0',
                                borderBottom: '1px dashed rgba(243,236,224,0.16)',
                            }}
                        >
                            <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                    <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', padding: '2px 8px', borderRadius: '999px', background: 'rgba(245,183,38,0.16)', color: '#f5b726' }}>
                                        {localizeStage(pool.tag, language) || localizeStatus(pool.tag, language)}
                                    </span>
                                    <span style={{ fontSize: '0.78rem', color: 'rgba(243,236,224,0.62)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <MapPin size={12} /> {pool.location}
                                    </span>
                                </div>
                                <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#f7f1e6' }}>{pool.name}</div>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '0.78rem', color: 'rgba(243,236,224,0.68)' }}>
                                    {React.createElement(pool.benefitIcon || Truck, { size: 13, color: '#8ce063' })}
                                    <span>{t('lpKeyBenefit')}: {pool.benefit}</span>
                                </div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: 'rgba(243,236,224,0.52)', fontWeight: 700 }}>{t('lpTotalLand')}</div>
                                <div className="km-num" style={{ fontSize: '0.94rem', fontWeight: 700, marginTop: '2px' }}>{pool.totalLand}</div>
                            </div>

                            <div>
                                <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: 'rgba(243,236,224,0.52)', fontWeight: 700 }}>{t('lpCropLabel')}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem', fontWeight: 700, marginTop: '2px' }}>
                                    {pool.crop === 'Wheat' ? <Wheat size={14} color="#f5b726" /> : <Leaf size={14} color="#8ce063" />}
                                    <span>{localizeCrop(pool.crop, language)}</span>
                                </div>
                            </div>

                            <button type="button" className="km-btn-brass" style={{ padding: '8px 14px', fontSize: '0.78rem', whiteSpace: 'nowrap' }} onClick={() => onSelectPool(pool)}>
                                {t('lpJoinGroup')} <ArrowRight size={14} />
                            </button>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '20px' }}>
                    <div>
                        <div style={{ fontWeight: 800, color: '#f7f1e6' }}>{t('lpStartNewTitle')}</div>
                        <div style={{ fontSize: '0.82rem', color: 'rgba(243,236,224,0.65)' }}>{t('lpStartNewDesc')}</div>
                    </div>
                    <button type="button" className="km-btn-ghost-loam" onClick={() => navigate('/collaborative/create-pool')}>
                        <Plus size={15} /> {t('lpCreateGroup')}
                    </button>
                </div>
            </section>
        </div>
    );
};

export default LandPoolingList;
