import React, { useState, useEffect } from 'react';
import {
    Search,
    CloudRain,
    Bug,
    IndianRupee,
    TrendingDown,
    Sun,
    AlertTriangle,
    Sprout,
    CheckCheck,
    X
} from 'lucide-react';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import SpotlightCard from '../components/ui/SpotlightCard';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { BentoGrid, BentoItem } from '../components/ui/BentoGrid';
import '../styles/global.css';

const FALLBACK_ALERTS = [
    {
        id: 'sample-1',
        icon: CloudRain,
        category: 'weather',
        type: 'critical',
        tag: 'Critical',
        title: 'Heavy Rain Warning',
        desc: 'Heavy rainfall expected in next 4 hours. Secure harvested crops.',
        footerIcon: CloudRain,
        footerText: 'Weather',
        time: 'Offline preview'
    },
    {
        id: 'sample-2',
        icon: Bug,
        category: 'pest',
        type: 'warning',
        tag: 'Warning',
        title: 'Pest Alert',
        desc: 'Pest warning in neighboring village. Check leaves for white spots.',
        footerIcon: Bug,
        footerText: 'Pest Control',
        time: 'Offline preview'
    }
];

const mapAlertVisual = (alert) => {
    const rawType = (alert.type || 'general').toLowerCase();
    const priority = (alert.priority || 'medium').toLowerCase();
    const cardType = priority === 'high' || priority === 'critical'
        ? 'critical'
        : priority === 'low' || priority === 'info'
            ? 'info'
            : 'warning';

    let icon = AlertTriangle;
    let category = 'general';
    let footerText = 'General';
    if (rawType.includes('weather') || rawType.includes('rain')) {
        icon = CloudRain;
        category = 'weather';
        footerText = 'Weather';
    } else if (rawType.includes('pest') || rawType.includes('disease')) {
        icon = Bug;
        category = 'pests';
        footerText = 'Pest Control';
    } else if (rawType.includes('market') || rawType.includes('price') || rawType.includes('mandi')) {
        icon = IndianRupee;
        category = 'mandi prices';
        footerText = 'Mandi Prices';
    } else if (rawType.includes('irrigation') || rawType.includes('water') || rawType.includes('crop')) {
        icon = Sprout;
        category = 'general';
        footerText = 'Crop Care';
    }

    return {
        id: alert.alert_id || alert._id,
        isLive: true,
        isRead: Boolean(alert.is_read || alert.status === 'read'),
        icon,
        category,
        type: cardType,
        tag: (alert.priority || cardType).toUpperCase(),
        title: alert.title || 'Farm Alert',
        desc: alert.message || '',
        footerIcon: icon,
        footerText,
        time: alert.created_at ? String(alert.created_at).slice(0, 10) : 'Recent'
    };
};

const PriorityAlerts = () => {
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
                setAlerts(list.map(mapAlertVisual));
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

    const sourceList = alerts.length > 0 ? alerts : (!loading ? FALLBACK_ALERTS : []);
    const filteredAlerts = sourceList.filter((a) => {
        const matchesCat = filter === 'all' || a.category === filter || a.footerText.toLowerCase().includes(filter);
        const q = searchText.trim().toLowerCase();
        const matchesSearch = !q || a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q);
        return matchesCat && matchesSearch;
    });

    return (
        <div className="fade-in">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '40px' }}>
                <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '24px' }}>
                    <div>
                        <h2 style={{ fontSize: '2rem', fontWeight: '900', margin: 0, color: 'var(--color-text-dark)' }}>Priority Alerts</h2>
                        <p style={{ fontSize: '1.1rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>Real-time updates on Weather, Pests, and Mandi Prices.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
                            <Search size={20} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--color-text-muted)' }} />
                            <input
                                id="alert-search"
                                name="alert-search"
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Search alerts..."
                                style={{
                                    width: '100%',
                                    padding: '11px 12px 11px 42px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--km-border)',
                                    backgroundColor: 'var(--km-surface)',
                                    outline: 'none',
                                    fontSize: '0.95rem'
                                }}
                            />
                        </div>
                        {alerts.length > 0 && (
                            <button
                                onClick={handleMarkAllRead}
                                style={{
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--color-border)',
                                    backgroundColor: 'white',
                                    color: 'var(--color-text-dark)',
                                    fontWeight: '600',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <CheckCheck size={18} /> Mark All Read
                            </button>
                        )}
                    </div>
                </div>

                <div>
                    <AnimatedTabs
                        layoutId="alerts-filter-tab"
                        activeTab={filter}
                        onChange={(id) => setFilter(id)}
                        tabs={[
                            { id: 'all', label: 'All Alerts' },
                            { id: 'weather', label: 'Weather' },
                            { id: 'pests', label: 'Pests' },
                            { id: 'mandi prices', label: 'Mandi Prices' },
                        ]}
                    />
                </div>

                <BentoGrid minColWidth="340px" gap="22px">
                    {loading && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>Loading alerts...</div>
                    )}
                    {!loading && filteredAlerts.length === 0 && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>No active alerts match your filter.</div>
                    )}
                    {filteredAlerts.map((alert, idx) => (
                        <BentoItem key={alert.id} index={idx}>
                            <AlertCard
                                icon={alert.icon}
                                type={alert.type}
                                tag={alert.tag}
                                title={alert.title}
                                desc={alert.desc}
                                footerIcon={alert.footerIcon}
                                footerText={alert.footerText}
                                time={alert.time}
                                isRead={alert.isRead}
                                onMarkRead={alert.isLive ? () => handleMarkRead(alert.id) : undefined}
                                onDismiss={alert.isLive ? () => handleDismiss(alert.id) : undefined}
                            />
                        </BentoItem>
                    ))}
                </BentoGrid>
            </div>
        </div>
    );
};

const AlertCard = ({ icon, type, tag, title, desc, footerIcon, footerText, time, isRead, onMarkRead, onDismiss }) => {
    const Icon = icon;
    const FooterIcon = footerIcon;

    // Theme Definitions
    const themes = {
        critical: {
            barColor: '#C2410C',
            iconColor: '#C2410C',
            tagBg: '#FFEDD5',
            tagText: '#9A3412',
            hoverShadow: 'rgba(194, 65, 12, 0.14)'
        },
        warning: {
            barColor: '#D97706',
            iconColor: '#B45309',
            tagBg: '#FEF3C7',
            tagText: '#B45309',
            hoverShadow: 'rgba(217, 119, 6, 0.14)'
        },
        info: {
            barColor: '#0369A1',
            iconColor: '#0369A1',
            tagBg: '#E0F2FE',
            tagText: '#0369A1',
            hoverShadow: 'rgba(3, 105, 161, 0.14)'
        }
    };

    const theme = themes[type] || themes.info;

    return (
        <SpotlightCard
            padding="24px"
            borderRadius="20px"
            spotlightColor={theme.hoverShadow}
            style={{ height: '100%' }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div style={{ width: '50px', height: '50px', backgroundColor: theme.tagBg, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={25} color={theme.iconColor} />
                </div>
                <span style={{
                    padding: '5px 11px',
                    backgroundColor: theme.tagBg,
                    color: theme.tagText,
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em'
                }}>{tag}</span>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '8px', lineHeight: 1.3, color: 'var(--km-ink)' }}>{title}</h3>
            <p style={{ fontSize: '0.94rem', color: 'var(--km-ink-secondary)', lineHeight: 1.55, margin: '0 0 22px 0' }}>{desc}</p>

            <div style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid var(--km-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--km-ink-muted)', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <FooterIcon size={15} /> {footerText} • {time}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {onMarkRead && !isRead && (
                        <button
                            onClick={onMarkRead}
                            style={{ padding: '5px 11px', borderRadius: '8px', border: '1px solid var(--km-neem-700)', backgroundColor: 'var(--km-neem-50)', color: 'var(--km-neem-800)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                        >
                            Mark Read
                        </button>
                    )}
                    {isRead && <span style={{ fontSize: '0.78rem', color: 'var(--km-neem-700)', fontWeight: 700 }}>Read</span>}
                    {onDismiss && (
                        <button
                            onClick={onDismiss}
                            title="Dismiss alert"
                            style={{ padding: '5px 8px', borderRadius: '8px', border: '1px solid var(--km-border)', backgroundColor: '#FFFFFF', color: 'var(--km-ink-secondary)', fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>
        </SpotlightCard>
    );
};

export default PriorityAlerts;
