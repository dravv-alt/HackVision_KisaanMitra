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
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Search alerts..."
                                style={{
                                    width: '100%',
                                    padding: '12px 12px 12px 44px',
                                    borderRadius: '12px',
                                    border: '1px solid var(--color-border)',
                                    outline: 'none',
                                    fontSize: '1rem'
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

                <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
                    {['All Alerts', 'Weather', 'Pests', 'Mandi Prices'].map((f) => {
                        const isActive = filter === f.toLowerCase() || (filter === 'all' && f === 'All Alerts');
                        return (
                            <button
                                key={f}
                                onClick={() => setFilter(f.toLowerCase() === 'all alerts' ? 'all' : f.toLowerCase())}
                                style={{
                                    padding: '8px 20px',
                                    borderRadius: '20px',
                                    backgroundColor: isActive ? 'var(--color-primary-green)' : 'var(--color-bg-beige)',
                                    color: isActive ? 'white' : 'var(--color-text-muted)',
                                    border: isActive ? 'none' : '1px solid var(--color-border)',
                                    fontWeight: '600',
                                    whiteSpace: 'nowrap',
                                    cursor: 'pointer'
                                }}
                            >
                                {f}
                            </button>
                        );
                    })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '32px' }}>
                    {loading && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>Loading alerts...</div>
                    )}
                    {!loading && filteredAlerts.length === 0 && (
                        <div className="card" style={{ padding: '24px', color: 'var(--color-text-muted)' }}>No active alerts match your filter.</div>
                    )}
                    {filteredAlerts.map((alert) => (
                        <AlertCard
                            key={alert.id}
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
                    ))}
                </div>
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
            barColor: '#CB6E5D', // Terracotta Red
            iconColor: '#CB6E5D',
            tagBg: 'rgba(203, 110, 93, 0.1)',
            tagText: '#CB6E5D',
            hoverShadow: 'rgba(203, 110, 93, 0.15)'
        },
        warning: {
            barColor: '#D9A54C', // Ochre
            iconColor: '#D9A54C',
            tagBg: 'rgba(217, 165, 76, 0.1)',
            tagText: '#D9A54C',
            hoverShadow: 'rgba(217, 165, 76, 0.15)'
        },
        info: {
            barColor: '#4A90E2', // Blue
            iconColor: '#4A90E2',
            tagBg: 'rgba(74, 144, 226, 0.1)',
            tagText: '#4A90E2',
            hoverShadow: 'rgba(74, 144, 226, 0.15)'
        }
    };

    const theme = themes[type] || themes.info;

    return (
        <div className="card hover-scale-shadow" style={{
            padding: '24px',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            paddingLeft: '32px',
            border: '1px solid var(--color-border)',
            transition: 'all 0.3s ease'
        }}>
            <style>{`
                .hover-scale-shadow:hover {
                    box-shadow: 0 10px 25px -5px ${theme.hoverShadow}, 0 8px 10px -6px ${theme.hoverShadow};
                    transform: translateY(-2px);
                }
            `}</style>

            {/* Color Bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '8px', backgroundColor: theme.barColor }}></div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div style={{ padding: '12px', backgroundColor: 'white', borderRadius: '50%', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <Icon size={32} color={theme.iconColor} />
                </div>
                <span style={{
                    padding: '4px 12px',
                    backgroundColor: theme.tagBg,
                    color: theme.tagText,
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    border: `1px solid ${theme.tagBg}`
                }}>{tag}</span>
            </div>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '8px', lineHeight: '1.3', color: 'var(--color-text-dark)' }}>{title}</h3>
            <p style={{ fontSize: '1.1rem', color: 'var(--color-text-muted)', lineHeight: '1.5', margin: '0 0 24px 0' }}>{desc}</p>

            <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', color: 'var(--color-text-muted)', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FooterIcon size={16} /> {footerText} • {time}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {onMarkRead && !isRead && (
                        <button
                            onClick={onMarkRead}
                            style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--color-primary-green)', backgroundColor: 'white', color: 'var(--color-primary-green)', fontSize: '0.78rem', fontWeight: '600', cursor: 'pointer' }}
                        >
                            Mark Read
                        </button>
                    )}
                    {isRead && <span style={{ fontSize: '0.78rem', color: 'var(--color-primary-green)', fontWeight: '600' }}>Read</span>}
                    {onDismiss && (
                        <button
                            onClick={onDismiss}
                            title="Dismiss alert"
                            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--color-border)', backgroundColor: 'white', color: 'var(--color-text-muted)', fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PriorityAlerts;
