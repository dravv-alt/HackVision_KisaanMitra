import React, { useState, useEffect } from 'react';
import { Search, CheckCheck, X } from 'lucide-react';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import { useLanguage } from '../context/LanguageContext';
import AnimatedTabs from '../components/ui/AnimatedTabs';

const mapAlertItem = (alert) => {
    const rawType = (alert.type || 'general').toLowerCase();
    const priority = (alert.priority || 'medium').toLowerCase();
    const cardType = priority === 'high' || priority === 'critical'
        ? 'critical'
        : priority === 'low' || priority === 'info'
            ? 'info'
            : 'warning';

    let category = 'general';
    let label = 'General';
    if (rawType.includes('weather') || rawType.includes('rain')) {
        category = 'weather';
        label = 'Weather';
    } else if (rawType.includes('pest') || rawType.includes('disease')) {
        category = 'pests';
        label = 'Pest Control';
    } else if (rawType.includes('market') || rawType.includes('price') || rawType.includes('mandi')) {
        category = 'mandi';
        label = 'Mandi';
    } else if (rawType.includes('irrigation') || rawType.includes('water') || rawType.includes('crop')) {
        category = 'general';
        label = 'Crop Care';
    }

    return {
        id: alert.alert_id || alert._id,
        isRead: Boolean(alert.is_read || alert.status === 'read'),
        category,
        type: cardType,
        tag: (alert.priority || cardType).toUpperCase(),
        title: alert.title || 'Farm Alert',
        desc: alert.message || '',
        label,
        time: alert.created_at ? String(alert.created_at).slice(0, 10) : 'Recent',
    };
};

const PriorityAlerts = () => {
    const { t } = useLanguage();
    const farmerId = getActiveFarmerId();
    const [filter, setFilter] = useState('all');
    const [searchText, setSearchText] = useState('');
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchAlerts = async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/alerts/${farmerId}`);
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data.alerts) ? data.alerts : [];
                setAlerts(list.map(mapAlertItem));
            }
        } catch (err) {
            console.error('Failed to fetch alerts:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [farmerId]);

    const handleMarkRead = async (alertId) => {
        const res = await apiFetch(`/alerts/mark-read/${encodeURIComponent(alertId)}`, { method: 'PUT' });
        if (res.ok) await fetchAlerts();
    };

    const handleMarkAllRead = async () => {
        const res = await apiFetch(`/alerts/mark-all-read/${farmerId}`, { method: 'PUT' });
        if (res.ok) await fetchAlerts();
    };

    const handleDismiss = async (alertId) => {
        const res = await apiFetch(`/alerts/dismiss/${encodeURIComponent(alertId)}`, { method: 'PUT' });
        if (res.ok) await fetchAlerts();
    };

    const filteredAlerts = alerts.filter((a) => {
        const matchesCat = filter === 'all' || a.category === filter;
        const q = searchText.trim().toLowerCase();
        const matchesSearch = !q || a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q);
        return matchesCat && matchesSearch;
    });

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.25rem)', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>
                        {t('priorityAlerts')}
                    </h1>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                        {t('navAlerts')}
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', width: '240px', maxWidth: '100%' }}>
                        <Search size={16} style={{ position: 'absolute', left: '2px', top: '10px', color: 'var(--km-ink-muted)' }} />
                        <input
                            id="alert-search"
                            name="alert-search"
                            type="text"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder={t('search')}
                            className="km-input-line"
                            style={{ paddingLeft: '26px' }}
                        />
                    </div>
                    {alerts.length > 0 && (
                        <button type="button" className="km-btn-secondary" onClick={handleMarkAllRead}>
                            <CheckCheck size={16} /> {t('altMarkAllRead')}
                        </button>
                    )}
                </div>
            </div>

            <AnimatedTabs
                layoutId="alerts-filter-tab"
                activeTab={filter}
                onChange={setFilter}
                tabs={[
                    { id: 'all', label: t('viewAll') },
                    { id: 'weather', label: t('weatherFallback') },
                    { id: 'pests', label: t('altPests') },
                    { id: 'mandi', label: t('mandiRates') },
                ]}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {loading && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div className="km-skeleton" style={{ height: '64px', borderRadius: '12px' }} />
                        <div className="km-skeleton" style={{ height: '64px', borderRadius: '12px' }} />
                    </div>
                )}

                {!loading && filteredAlerts.length === 0 && (
                    <div style={{ padding: '24px 6px', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                        {t('allClearAlerts')}
                    </div>
                )}

                {!loading && filteredAlerts.map((alert) => {
                    const isCritical = alert.type === 'critical';
                    const isWarning = alert.type === 'warning';
                    const dotColor = isCritical ? '#ff5c28' : isWarning ? '#f5b726' : '#5bb6ea';
                    return (
                        <div
                            key={alert.id}
                            className="km-sonar"
                            style={{
                                opacity: alert.isRead ? 0.68 : 1,
                                alignItems: 'flex-start',
                                padding: '16px 18px',
                            }}
                        >
                            <div className="km-sonar-ring" aria-hidden="true" style={{ marginTop: '2px' }}>
                                <span className="km-sonar-core" style={{ background: dotColor }} />
                            </div>

                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.98rem', fontWeight: 700, color: '#f7f1e6' }}>
                                        {alert.title}
                                    </span>
                                    <span style={{
                                        fontSize: '0.66rem',
                                        fontWeight: 800,
                                        padding: '2px 7px',
                                        borderRadius: '4px',
                                        background: isCritical ? '#c8431b' : isWarning ? '#e59c0b' : 'rgba(91,182,234,0.22)',
                                        color: isCritical ? '#fff' : isWarning ? '#1b1510' : '#a7dcfa',
                                    }}>
                                        {alert.tag}
                                    </span>
                                </div>
                                {alert.desc && (
                                    <p style={{ margin: '5px 0 8px 0', fontSize: '0.86rem', color: 'rgba(243,236,224,0.78)', lineHeight: 1.48 }}>
                                        {alert.desc}
                                    </p>
                                )}
                                <div className="km-num" style={{ fontSize: '0.7rem', color: 'rgba(243,236,224,0.52)' }}>
                                    {alert.label} · {alert.time}
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                {!alert.isRead && (
                                    <button
                                        type="button"
                                        className="km-btn-ghost-loam"
                                        style={{ padding: '5px 11px', fontSize: '0.74rem' }}
                                        onClick={() => handleMarkRead(alert.id)}
                                    >
                                        {t('altRead')}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleDismiss(alert.id)}
                                    aria-label="Dismiss alert"
                                    style={{
                                        width: '28px',
                                        height: '28px',
                                        borderRadius: '999px',
                                        border: '1px solid rgba(243,236,224,0.22)',
                                        background: 'transparent',
                                        color: 'rgba(243,236,224,0.72)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                    }}
                                >
                                    <X size={13} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default PriorityAlerts;
