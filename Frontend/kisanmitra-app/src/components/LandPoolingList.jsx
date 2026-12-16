import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Filter,
    Plus,
    MapPin,
    Users,
    Leaf,
    Truck,
    Store,
    Settings,
    ArrowRight,
    Wheat
} from 'lucide-react';
import '../styles/global.css';
import MapComponent from './MapComponent';

const FALLBACK_POOLS = [
    {
        id: 'sample-1',
        name: "Village Wheat Cooperative",
        location: "Ludhiana North, Punjab",
        totalLand: "45 Acres",
        landSizeAcres: 45,
        crop: "Wheat",
        cropPreference: "Wheat",
        tag: "Active",
        tagColor: "green",
        currentStage: "formation",
        status: "open",
        joinedCount: 8,
        benefit: "Bulk Buyer Targeted",
        benefitIcon: Truck
    },
    {
        id: 'sample-2',
        name: "Organic Veggies Collective",
        location: "Samrala, Punjab",
        totalLand: "12 Acres",
        landSizeAcres: 12,
        crop: "Mixed Veg",
        cropPreference: "Vegetables",
        tag: "Filling Fast",
        tagColor: "orange",
        currentStage: "aggregation",
        status: "open",
        joinedCount: 5,
        benefit: "Direct Retail Access",
        benefitIcon: Store
    },
    {
        id: 'sample-3',
        name: "Paddy Field Alliance",
        location: "Khanna District",
        totalLand: "85 Acres",
        landSizeAcres: 85,
        crop: "Rice",
        cropPreference: "Rice",
        tag: "New",
        tagColor: "blue",
        currentStage: "negotiation",
        status: "open",
        joinedCount: 12,
        benefit: "Shared Machinery",
        benefitIcon: Settings
    }
];

const LandPoolingList = ({ pools = [], onSelectPool, onBack }) => {
    const navigate = useNavigate();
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
                tagColor: status === 'matched' ? 'blue' : 'green',
                benefit: status === 'matched' ? 'Active Collective' : 'Open for Pooling',
                benefitIcon: status === 'matched' ? Store : Truck
            };
        })
        : FALLBACK_POOLS;

    const visiblePools = normalizedPools.filter((pool) => {
        if (activeFilter === 'All') return true;
        const f = activeFilter.toLowerCase();
        return (
            (pool.crop || '').toLowerCase().includes(f) ||
            (pool.location || '').toLowerCase().includes(f)
        );
    });

    return (
        <div className="fade-in">
            {/* Header / Filter Toolbar */}
            <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    {onBack && (
                        <button
                            onClick={onBack}
                            style={{ background: 'none', border: 'none', padding: 0, marginBottom: '8px', color: 'var(--color-text-muted)', cursor: 'pointer', fontWeight: '600' }}
                        >
                            ← Back to Overview
                        </button>
                    )}
                    <h2 style={{ fontSize: '2rem', fontWeight: '900', margin: 0, color: 'var(--color-text-dark)' }}>Available Land Pools</h2>
                    <p style={{ fontSize: '1.1rem', color: 'var(--color-text-muted)', marginTop: '8px', maxWidth: '600px' }}>Join collaborative farming groups in your area to share resources, reduce costs, and access bulk buyers.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => setShowFilters((current) => !current)} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        backgroundColor: 'white',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        color: 'var(--color-text-dark)',
                        cursor: 'pointer'
                    }}>
                        <Filter size={18} /> Filter
                    </button>
                    <button onClick={() => navigate('/collaborative/create-pool')} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 16px',
                        backgroundColor: 'var(--color-text-dark)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                    }}>
                        <Plus size={18} /> Create Group
                    </button>
                </div>

                {showFilters && (
                    <div className="card" style={{ width: '100%', marginBottom: '8px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontWeight: '700', color: 'var(--color-text-muted)' }}>Quick filters:</span>
                        {['All', 'Wheat', 'Rice', 'Veg', 'Punjab', 'Maharashtra'].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setActiveFilter(filter)}
                                style={{
                                    padding: '8px 14px',
                                    borderRadius: '9999px',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: activeFilter === filter ? 'var(--color-primary-green)' : 'white',
                                    color: activeFilter === filter ? 'white' : 'var(--color-text-dark)',
                                    cursor: 'pointer',
                                    fontWeight: '600'
                                }}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* MAP VIEW INTEGRATION */}
            <div style={{ marginBottom: '32px' }}>
                <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
                    <MapComponent
                        lat={30.9010}
                        lon={75.8573}
                        height="250px"
                        zoom={11}
                        markers={[
                            { lat: 30.91, lon: 75.85, popupText: visiblePools[0]?.name || "Village Wheat Cooperative" },
                            { lat: 30.88, lon: 75.90, popupText: visiblePools[1]?.name || "Organic Veggies Collective" },
                            { lat: 30.95, lon: 75.80, popupText: visiblePools[2]?.name || "Paddy Field Alliance" }
                        ]}
                    />
                    <div style={{ padding: '8px 16px', borderTop: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                        <MapPin size={16} color="var(--color-primary-green)" /> Showing {visiblePools.length} pool{visiblePools.length === 1 ? '' : 's'}
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
                {visiblePools.map((pool) => (
                    <PoolCard
                        key={pool.id}
                        tag={pool.tag}
                        tagColor={pool.tagColor}
                        title={pool.name}
                        location={pool.location}
                        totalLand={pool.totalLand}
                        crop={pool.crop}
                        benefit={pool.benefit}
                        benefitIcon={pool.benefitIcon || Truck}
                        onClick={() => onSelectPool(pool)}
                    />
                ))}

                {/* New Pool CTA Card */}
                <button
                    onClick={() => navigate('/collaborative/create-pool')}
                    style={{
                        backgroundColor: 'transparent',
                        border: '2px dashed var(--color-border)',
                        borderRadius: '16px',
                        padding: '24px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        minHeight: '300px',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                    className="hover-border-primary"
                >
                    <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-card-brown)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '16px'
                    }}>
                        <Plus size={32} color="var(--color-text-muted)" />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '4px', color: 'var(--color-text-dark)' }}>Start a New Pool</h3>
                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>Can't find a suitable group?<br />Start one for your village.</p>
                    </div>
                </button>

            </div>
        </div>
    );
};

const PoolCard = ({ tag, tagColor, title, location, totalLand, crop, benefit, benefitIcon, onClick }) => {
    const BenefitIcon = benefitIcon;
    const getTagStyles = (color) => {
        const styles = {
            green: { bg: '#E8F5E9', text: '#2E7D32' },
            orange: { bg: '#FFF3E0', text: '#EF6C00' },
            blue: { bg: '#E3F2FD', text: '#1565C0' },
        };
        return styles[color] || styles.green;
    };

    const tagStyle = getTagStyles(tagColor);

    return (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div>
                    <div style={{ marginBottom: '4px' }}>
                        <span style={{
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '0.7rem',
                            fontWeight: 'bold',
                            textTransform: 'uppercase',
                            backgroundColor: tagStyle.bg,
                            color: tagStyle.text
                        }}>
                            {tag}
                        </span>
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: '0 0 4px 0', color: 'var(--color-text-dark)' }}>{title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                        <MapPin size={16} /> {location}
                    </div>
                </div>
                <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'white',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary-green)'
                }}>
                    <Users size={20} />
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.6)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)' }}>
                    <p style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>TOTAL LAND</p>
                    <p style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0 }}>{totalLand}</p>
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.6)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)' }}>
                    <p style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>CROP</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {crop === 'Wheat' ? (
                            <Wheat size={16} color="var(--color-accent-ochre)" />
                        ) : (
                            <Leaf size={16} color="var(--color-accent-ochre)" />
                        )}
                        <p style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0 }}>{crop}</p>
                    </div>
                </div>
            </div>

            <div style={{
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '24px',
                border: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <BenefitIcon size={20} color="var(--color-accent-ochre)" />
                <div>
                    <p style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--color-text-muted)', marginBottom: '0' }}>Key Benefit</p>
                    <p style={{ fontSize: '0.9rem', fontWeight: 'bold', margin: 0 }}>{benefit}</p>
                </div>
            </div>

            <button
                onClick={onClick}
                style={{
                    marginTop: 'auto',
                    width: '100%',
                    padding: '14px',
                    backgroundColor: 'var(--color-primary-green)',
                    color: 'white',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                }}
            >
                Join Group <ArrowRight size={20} />
            </button>
        </div>
    );
};

export default LandPoolingList;
