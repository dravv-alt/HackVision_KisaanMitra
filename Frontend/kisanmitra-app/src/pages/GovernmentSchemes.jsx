import React, { useState, useEffect } from 'react';
import { ExternalLink, ArrowUpRight, Search } from 'lucide-react';
import { toast } from 'sonner';
import ContourDivider from '../components/krishi/ContourDivider';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { useLanguage } from '../context/LanguageContext';

const GovernmentSchemes = () => {
    const { t } = useLanguage();
    const filterTabs = [
        { id: 'All Schemes', label: t('schTabAll') },
        { id: 'Crop Based', label: t('schTabCrop') },
        { id: 'Location Based', label: t('schTabState') },
        { id: 'Subsidy', label: t('schTabSubsidy') },
        { id: 'Insurance', label: t('schTabInsurance') },
        { id: 'Equipment', label: t('schTabEquip') },
    ];
    const [activeFilter, setActiveFilter] = useState('All Schemes');
    const [query, setQuery] = useState('');
    const [schemes, setSchemes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, new: 0 });

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                const res = await fetch('/api/v1/schemes');
                if (!res.ok) throw new Error('Failed to fetch schemes');
                const data = await res.json();
                setSchemes(data.schemeCards || []);
                setStats({ total: data.totalSchemes || 0, new: data.newSchemesCount || 0 });
            } catch (error) {
                console.error('Error loading schemes:', error);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const filteredList = schemes.filter((s) => {
        const cat = (s.categoryDisplay || '').toLowerCase();
        const scope = (s.scope || '').toLowerCase();
        const desc = (s.description || '').toLowerCase();
        const name = (s.schemeName || '').toLowerCase();
        const q = query.trim().toLowerCase();
        const matchesQuery = !q || name.includes(q) || desc.includes(q) || cat.includes(q);
        if (!matchesQuery) return false;
        if (activeFilter === 'All Schemes') return true;
        if (activeFilter.includes('Crop')) return cat.includes('crop') || name.includes('crop') || desc.includes('crop');
        if (activeFilter.includes('Location')) return scope.includes('state') || scope.includes('district');
        if (activeFilter.includes('Subsidy')) return cat.includes('subsidy') || desc.includes('subsidy');
        if (activeFilter.includes('Insurance')) return cat.includes('insurance') || desc.includes('insurance') || name.includes('bima');
        if (activeFilter.includes('Equipment')) return cat.includes('equipment') || cat.includes('machin') || desc.includes('equipment') || desc.includes('tractor');
        return true;
    });

    const featured = schemes.find((s) => s.categoryDisplay?.includes('Subsidy') || s.schemeName?.includes('PM-Kisan')) || schemes[0];

    const openLink = (link) => {
        if (link) {
            window.open(link, '_blank', 'noopener,noreferrer');
        } else {
            toast.info('Official portal link not available yet.');
        }
    };

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Open Sky Header + Filter */}
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {t('schTitle')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)', maxWidth: '520px' }}>
                            {t('schSub')}
                            {stats.new > 0 && <strong style={{ color: 'var(--km-brass-700)' }}> {stats.new} {t('schNewlyAdded')}</strong>}
                        </p>
                    </div>
                    <div style={{ position: 'relative', width: '240px', maxWidth: '100%' }}>
                        <Search size={15} style={{ position: 'absolute', left: '2px', top: '10px', color: 'var(--km-ink-muted)' }} />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('schSearch')}
                            className="km-input-line"
                            style={{ paddingLeft: '24px' }}
                        />
                    </div>
                </div>

                {/* Featured Top-Match Band (open ruled surface, no BorderBeam box!) */}
                {!loading && featured && activeFilter === 'All Schemes' && !query && (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 1fr) auto',
                        gap: '20px',
                        alignItems: 'center',
                        padding: '18px 0',
                        borderTop: '1px solid rgba(27,21,16,0.2)',
                        borderBottom: '1px solid rgba(27,21,16,0.14)',
                    }}>
                        <div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--km-brass-700)', marginBottom: '4px' }}>
                                {t('schRecommended')}
                            </div>
                            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: '0 0 4px 0' }}>{featured.schemeName}</h2>
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--km-ink-secondary)', maxWidth: '640px' }}>{featured.description}</p>
                            {featured.benefits && (
                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--km-leaf-800)', marginTop: '6px' }}>
                                    {featured.benefits}
                                </div>
                            )}
                        </div>
                        <button type="button" className="km-btn-primary" onClick={() => openLink(featured.officialLink)}>
                            {t('schApply')} <ExternalLink size={15} />
                        </button>
                    </div>
                )}

                <AnimatedTabs
                    layoutId="schemes-filter-tabs"
                    activeTab={activeFilter}
                    onChange={setActiveFilter}
                    tabs={filterTabs}
                />
            </div>

            <ContourDivider />

            {/* Lower Black-Loam Ruled Directory */}
            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    <div className="km-section-head">
                        <span>{t('schDirectory')}</span>
                        <span className="km-num" style={{ fontSize: '0.74rem', opacity: 0.65 }}>
                            {filteredList.length} / {stats.total || schemes.length}
                        </span>
                    </div>

                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '12px' }}>
                            <div className="km-skeleton" style={{ width: '75%' }} />
                            <div className="km-skeleton" style={{ width: '58%' }} />
                            <div className="km-skeleton" style={{ width: '82%' }} />
                        </div>
                    ) : filteredList.length === 0 ? (
                        <div style={{ padding: '26px 0', color: 'rgba(243,236,224,0.65)' }}>{t('schEmpty')}</div>
                    ) : (
                        <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                            {filteredList.map((scheme, idx) => (
                                <button
                                    key={scheme.schemeId || idx}
                                    type="button"
                                    onClick={() => openLink(scheme.officialLink)}
                                    style={{
                                        width: '100%',
                                        background: 'transparent',
                                        border: 'none',
                                        borderBottom: '1px dashed rgba(243,236,224,0.16)',
                                        padding: '18px 4px',
                                        color: '#f3ece0',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        display: 'grid',
                                        gridTemplateColumns: '40px minmax(0, 1fr) auto',
                                        gap: '14px',
                                        alignItems: 'center',
                                    }}
                                >
                                    <span className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726', fontWeight: 700 }}>
                                        {String(idx + 1).padStart(2, '0')}
                                    </span>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '1.06rem', fontWeight: 700 }}>{scheme.schemeName}</span>
                                            <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(243,236,224,0.1)', color: 'rgba(243,236,224,0.78)' }}>
                                                {scheme.categoryDisplay || scheme.scope || 'Scheme'}
                                            </span>
                                        </div>
                                        <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: 'rgba(243,236,224,0.7)', lineHeight: 1.48 }}>
                                            {scheme.description}
                                        </p>
                                    </div>
                                    <ArrowUpRight size={17} color="#f5b726" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default GovernmentSchemes;
