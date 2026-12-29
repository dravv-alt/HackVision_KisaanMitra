import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    CloudSun,
    Droplet,
    Sprout,
    Store,
    TrendingUp,
    TrendingDown,
    Minus,
    Wallet,
    ShoppingCart,
    Bell,
    AlertTriangle,
    Bug,
    ChevronRight,
    MapPin,
    Wheat,
    Flower2,
    Camera,
    PlusCircle,
    Mic
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    Tooltip as RechartsTooltip
} from 'recharts';
import FarmingCalendar from '../components/Calendar/FarmingCalendar';
import SpotlightCard from '../components/ui/SpotlightCard';
import BlurText from '../components/ui/BlurText';
import CountUp from '../components/ui/CountUp';
import AnimatedList from '../components/ui/AnimatedList';
import { BentoGrid, BentoItem } from '../components/ui/BentoGrid';
import '../styles/global.css';

const formatLabel = (str = '') => {
    if (!str) return '';
    return str
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [finance, setFinance] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, financeRes] = await Promise.all([
                    fetch('/api/v1/dashboard/stats'),
                    fetch('/api/v1/dashboard/finance'),
                ]);
                const [statsData, financeData] = await Promise.all([
                    statsRes.json(),
                    financeRes.json(),
                ]);
                setStats(statsData);
                setFinance(financeData);
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="km-hero-banner" style={{ minHeight: '160px', opacity: 0.9 }}>
                    <h2 style={{ fontSize: '1.6rem', marginBottom: '6px' }}>Namaste, Ramesh</h2>
                    <p style={{ color: 'rgba(255,255,255,0.78)' }}>Gathering your farm pulse, weather & alerts...</p>
                </div>
            </div>
        );
    }

    const activeCrops = stats?.active_crops_preview ?? [];
    const marketPrices = stats?.market_prices ?? [];
    const alerts = stats?.alerts_preview ?? [];
    const weatherLocation = stats?.weather?.location;
    const weatherArea = weatherLocation?.district || weatherLocation?.village || weatherLocation?.pincode || 'Your area';
    const revenueNum = Number(finance?.revenue ?? 0);
    const expensesNum = Number(finance?.expenses ?? 0);
    const netNum = revenueNum - expensesNum;
    const totalCash = Math.max(revenueNum + expensesNum, 1);
    const revPct = Math.min(100, Math.round((revenueNum / totalCash) * 100));
    const expPct = Math.min(100, Math.round((expensesNum / totalCash) * 100));

    const revenueSub = finance?.revenue_change && !String(finance.revenue_change).toLowerCase().includes('no live')
        ? finance.revenue_change
        : (revenueNum > 0 ? 'Recorded income' : 'No income recorded yet');

    const recentTx = Array.isArray(finance?.recent_transactions) ? finance.recent_transactions : [];
    const sparklineData = [...recentTx].reverse().map((tx, idx) => {
        const amt = Math.abs(Number(tx.amount || 0));
        const typeStr = String(tx.type || '').toLowerCase();
        const isInc = typeStr.includes('inc') || typeStr.includes('credit') || typeStr.includes('आय');
        return {
            name: tx.category ? formatLabel(tx.category) : `#${idx + 1}`,
            value: isInc ? amt : -amt,
            amount: amt,
            kind: isInc ? 'Income' : 'Expense',
        };
    });

    const expensesSub = finance?.expenses_change && !String(finance.expenses_change).toLowerCase().includes('no live')
        ? finance.expenses_change
        : (expensesNum > 0 ? 'Recorded expenses' : 'No expenses recorded yet');

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

            {/* Empowering Hero Banner with Integrated Weather */}
            <section className="km-hero-banner">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '24px' }}>
                    <div style={{ maxWidth: '560px' }}>
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '5px 12px',
                            borderRadius: '9999px',
                            backgroundColor: 'rgba(252, 211, 77, 0.16)',
                            border: '1px solid rgba(252, 211, 77, 0.35)',
                            color: '#FDE68A',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                            marginBottom: '14px'
                        }}>
                            <span>नमस्ते</span>
                            <span>•</span>
                            <span>{weatherArea}</span>
                        </div>

                        <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', fontWeight: 800, margin: '0 0 8px 0', lineHeight: 1.15 }}>
                            <BlurText text="Namaste, Ramesh" />
                        </h2>
                        <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.82)', margin: '0 0 20px 0' }}>
                            Your farm at a glance — {activeCrops.length} active {activeCrops.length === 1 ? 'crop' : 'crops'} and {stats?.unread_alerts ?? 0} unread alerts today.
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                            <button type="button" className="km-hero-pill" onClick={() => navigate('/farm-management/farming')}>
                                <Camera size={16} color="#FDE68A" /> Crop Doctor
                            </button>
                            <button type="button" className="km-hero-pill" onClick={() => navigate('/finance')}>
                                <PlusCircle size={16} color="#86EFAC" /> Add Expense
                            </button>
                            <button
                                type="button"
                                className="km-hero-pill"
                                style={{ backgroundColor: '#D97706', borderColor: '#F59E0B' }}
                                onClick={() => window.dispatchEvent(new Event('kisanmitra:open-voice'))}
                            >
                                <Mic size={16} color="#FFFFFF" /> Ask in Hindi
                            </button>
                        </div>
                    </div>

                    {/* Weather Strip */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '20px',
                        padding: '18px 22px',
                        borderRadius: '18px',
                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingRight: '20px', borderRight: '1px solid rgba(255,255,255,0.18)' }}>
                            <CloudSun size={34} color="#FCD34D" />
                            <div>
                                <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>
                                    {stats?.weather?.temp !== null && stats?.weather?.temp !== undefined
                                        ? <CountUp to={stats.weather.temp} suffix="°C" duration={0.7} />
                                        : '—'}
                                </div>
                                <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.78)' }}>
                                    {stats?.weather?.condition ?? 'Weather'}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Droplet size={24} color="#86EFAC" />
                            <div>
                                <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>
                                    {stats?.weather?.chance_of_rain !== null && stats?.weather?.chance_of_rain !== undefined
                                        ? <CountUp to={stats.weather.chance_of_rain} suffix="%" duration={0.7} />
                                        : '—'}
                                </div>
                                <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'rgba(255,255,255,0.78)' }}>
                                    Rain Chance
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Quick KPI Strip */}
            <BentoGrid minColWidth="210px" gap="16px">
                <BentoItem index={0}>
                    <KpiTile label="Active Crops" value={<CountUp to={stats?.active_crops ?? activeCrops.length} duration={0.7} />} sub="Across your fields" icon={Sprout} color="#2D6A4F" bg="#E8F3EC" glow="rgba(45, 106, 79, 0.1)" onClick={() => navigate('/active-crops')} />
                </BentoItem>
                <BentoItem index={1}>
                    <KpiTile label="Net Cash Position" value={<CountUp to={Math.abs(netNum)} prefix="₹" duration={0.9} />} sub={netNum >= 0 ? 'Positive balance' : 'Net outflow'} icon={Wallet} color={netNum >= 0 ? '#1B4332' : '#C2410C'} bg={netNum >= 0 ? '#E8F3EC' : '#FFF5F0'} glow={netNum >= 0 ? 'rgba(27, 67, 50, 0.1)' : 'rgba(194, 65, 12, 0.1)'} onClick={() => navigate('/finance')} />
                </BentoItem>
                <BentoItem index={2}>
                    <KpiTile label="Unread Alerts" value={<CountUp to={stats?.unread_alerts ?? alerts.length} duration={0.6} />} sub="Weather, pests & prices" icon={Bell} color="#B45309" bg="#FEF3C7" glow="rgba(217, 119, 6, 0.12)" onClick={() => navigate('/alerts')} />
                </BentoItem>
                <BentoItem index={3}>
                    <KpiTile label="Location" value={weatherArea} sub="Live weather synced" icon={MapPin} color="#0369A1" bg="#E0F2FE" glow="rgba(3, 105, 161, 0.1)" />
                </BentoItem>
            </BentoGrid>

            {/* Main 2-Column Bento Grid */}
            <BentoGrid minColWidth="340px" gap="24px">

                {/* Active Crops Summary */}
                <BentoItem index={0}>
                <Link to="/active-crops" style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
                    <SpotlightCard style={{ height: '100%' }} padding="22px" spotlightColor="rgba(45, 106, 79, 0.09)" onClick={() => {}}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--km-neem-100)', color: 'var(--km-neem-800)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Sprout size={21} />
                                </div>
                                <h3 style={{ fontSize: '1.12rem', fontWeight: 700, margin: 0 }}>Active Crops</h3>
                            </div>
                            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--km-neem-700)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                View Field <ChevronRight size={16} />
                            </span>
                        </div>

                        <AnimatedList gap="10px">
                            {activeCrops.length > 0 ? activeCrops.map((crop) => (
                                <CropRow
                                    key={crop.id}
                                    name={formatLabel(crop.name)}
                                    status={formatLabel(crop.status)}
                                    statusColor={crop.statusColor}
                                    planted={crop.planted}
                                    icon={getCropIcon(crop.name)}
                                    iconBg={crop.iconBg}
                                    iconColor={crop.iconColor}
                                />
                            )) : (
                                <div style={{ padding: '18px', borderRadius: '12px', backgroundColor: 'var(--km-surface-tint)', border: '1px dashed var(--km-border-strong)', color: 'var(--km-ink-secondary)', fontSize: '0.9rem' }}>
                                    No live crop records found yet. Add a crop from Farm Management.
                                </div>
                            )}
                        </AnimatedList>
                    </SpotlightCard>
                </Link>
                </BentoItem>

                {/* Mandi Prices */}
                <BentoItem index={1}>
                <SpotlightCard style={{ height: '100%' }} padding="22px" spotlightColor="rgba(217, 119, 6, 0.09)">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--km-marigold-100)', color: 'var(--km-marigold-700)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Store size={21} />
                            </div>
                            <h3 style={{ fontSize: '1.12rem', fontWeight: 700, margin: 0 }}>Mandi Prices</h3>
                        </div>
                        <span className="km-badge km-badge-marigold">Market Pulse</span>
                    </div>

                    {marketPrices.length > 0 ? (
                        <div style={{ overflowX: 'auto', border: '1px solid var(--km-border)', borderRadius: '12px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                <thead style={{ backgroundColor: 'var(--km-surface-tint)' }}>
                                    <tr>
                                        <th style={{ textAlign: 'left', padding: '11px 14px', color: 'var(--km-ink-muted)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Crop</th>
                                        <th style={{ textAlign: 'left', padding: '11px 14px', color: 'var(--km-ink-muted)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Price / Qt</th>
                                        <th style={{ textAlign: 'right', padding: '11px 14px', color: 'var(--km-ink-muted)', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Trend</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {marketPrices.map((price, index) => (
                                        <PriceRow
                                            key={price.id}
                                            crop={formatLabel(price.crop)}
                                            price={price.price}
                                            trend={price.trend}
                                            trendDir={price.trendDir}
                                            isLast={index === marketPrices.length - 1}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '28px 20px',
                            textAlign: 'center',
                            borderRadius: '14px',
                            backgroundColor: 'var(--km-surface-tint)',
                            border: '1px dashed var(--km-border-strong)'
                        }}>
                            <Store size={30} color="var(--km-marigold-600)" style={{ marginBottom: '10px', opacity: 0.85 }} />
                            <div style={{ fontWeight: 700, color: 'var(--km-ink)', marginBottom: '4px' }}>Live Mandi Feed Idle</div>
                            <p style={{ fontSize: '0.86rem', color: 'var(--km-ink-secondary)', margin: '0 0 14px 0', maxWidth: '280px' }}>
                                Plan your harvest sale and compare nearby APMC rates directly in Post-Harvest.
                            </p>
                            <button type="button" className="km-btn-secondary" onClick={() => navigate('/farm-management/post-harvest')}>
                                Open Market Guide <ChevronRight size={15} />
                            </button>
                        </div>
                    )}
                </SpotlightCard>
                </BentoItem>

                {/* Financial Overview */}
                <BentoItem index={2}>
                <Link to="/finance" style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
                    <SpotlightCard style={{ height: '100%' }} padding="22px" spotlightColor="rgba(45, 106, 79, 0.09)" onClick={() => {}}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--km-neem-100)', color: 'var(--km-neem-800)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Wallet size={21} />
                                </div>
                                <h3 style={{ fontSize: '1.12rem', fontWeight: 700, margin: 0 }}>Financial Overview</h3>
                            </div>
                            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--km-neem-700)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                Full Ledger <ChevronRight size={16} />
                            </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px' }}>
                            <FinanceCard
                                title="Total Revenue"
                                amount={`₹${revenueNum.toLocaleString('en-IN')}`}
                                barPercent={`${revPct}%`}
                                barColor="var(--km-neem-700)"
                                change={revenueSub}
                                changeColor="var(--km-neem-700)"
                                icon={TrendingUp}
                            />
                            <FinanceCard
                                title="Total Expenses"
                                amount={`₹${expensesNum.toLocaleString('en-IN')}`}
                                barPercent={`${expPct}%`}
                                barColor="var(--km-terracotta-600)"
                                change={expensesSub}
                                changeColor="var(--km-terracotta-600)"
                                icon={ShoppingCart}
                            />
                        </div>

                        {sparklineData.length > 1 && (
                            <div style={{ marginTop: '14px', padding: '12px 14px 8px', borderRadius: '14px', backgroundColor: 'var(--km-surface-tint)', border: '1px solid var(--km-border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--km-ink-muted)' }}>
                                        Recent Cashflow Pulse
                                    </span>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--km-neem-700)' }}>
                                        Last {sparklineData.length} entries
                                    </span>
                                </div>
                                <div style={{ width: '100%', height: '84px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={sparklineData}>
                                            <defs>
                                                <linearGradient id="kmSparkGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.28} />
                                                    <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0.02} />
                                                </linearGradient>
                                            </defs>
                                            <RechartsTooltip
                                                formatter={(_val, _name, item) => [`₹${Number(item?.payload?.amount || 0).toLocaleString('en-IN')}`, item?.payload?.kind || 'Entry']}
                                                contentStyle={{ borderRadius: '10px', border: '1px solid #E5E0D5', fontSize: '0.78rem' }}
                                            />
                                            <Area type="monotone" dataKey="amount" stroke="#2D6A4F" strokeWidth={2.2} fill="url(#kmSparkGrad)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </SpotlightCard>
                </Link>
                </BentoItem>

                {/* Priority Alerts */}
                <BentoItem index={3}>
                <Link to="/alerts" style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
                    <SpotlightCard style={{ height: '100%' }} padding="22px" spotlightColor="rgba(194, 65, 12, 0.08)" onClick={() => {}}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--km-terracotta-50)', color: 'var(--km-terracotta-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Bell size={21} />
                                </div>
                                <h3 style={{ fontSize: '1.12rem', fontWeight: 700, margin: 0 }}>Priority Alerts</h3>
                            </div>
                            <span className="km-badge km-badge-clay">{stats?.unread_alerts ?? 0} New</span>
                        </div>

                        <AnimatedList gap="10px">
                            {alerts.length > 0 ? alerts.map((alert) => (
                                <AlertRow
                                    key={alert.id}
                                    title={alert.title}
                                    desc={alert.desc}
                                    type={alert.type}
                                    icon={getAlertIcon(alert.iconType)}
                                />
                            )) : (
                                <div style={{ padding: '18px', borderRadius: '12px', backgroundColor: 'var(--km-surface-tint)', color: 'var(--km-ink-secondary)', fontSize: '0.9rem' }}>
                                    All clear — no urgent alerts right now.
                                </div>
                            )}
                        </AnimatedList>
                    </SpotlightCard>
                </Link>
                </BentoItem>
            </BentoGrid>

            {/* Compact Calendar */}
            <FarmingCalendar compact={true} onOpenCalendar={() => navigate('/farm-management/calendar')} />
        </div>
    );
};

const KpiTile = ({ label, value, sub, icon, color, bg, glow, onClick }) => (
    <SpotlightCard
        onClick={onClick}
        padding="16px 18px"
        borderRadius="18px"
        spotlightColor={glow || 'rgba(45, 106, 79, 0.09)'}
        style={{ height: '100%' }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '13px',
                backgroundColor: bg,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
            }}>
                {React.createElement(icon, { size: 21 })}
            </div>
            <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--km-ink-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {label}
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--km-ink)', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {value}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--km-ink-secondary)' }}>{sub}</div>
            </div>
        </div>
    </SpotlightCard>
);

const CropRow = ({ name, status, statusColor, planted, icon, iconBg, iconColor }) => {
    let badgeClass = 'km-badge km-badge-neutral';
    if (statusColor === 'green') badgeClass = 'km-badge km-badge-green';
    else if (statusColor === 'yellow') badgeClass = 'km-badge km-badge-marigold';

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: '13px',
                backgroundColor: 'var(--km-surface-tint)',
                border: '1px solid var(--km-border)',
                transition: 'all 0.18s ease'
            }}
            className="hover-border-primary"
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: iconBg || 'var(--km-neem-100)',
                    color: iconColor || 'var(--km-neem-800)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    {React.createElement(icon, { size: 20 })}
                </div>
                <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--km-ink)' }}>{name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--km-ink-secondary)' }}>{planted}</div>
                </div>
            </div>
            <span className={badgeClass}>
                {status === 'Needs Water' && <Droplet size={11} />}
                {status}
            </span>
        </div>
    );
};

const getCropIcon = (name = '') => {
    const normalized = name.toLowerCase();
    if (normalized.includes('wheat') || normalized.includes('गेह')) return Wheat;
    if (normalized.includes('mustard') || normalized.includes('सरसों')) return Flower2;
    return Sprout;
};

const getAlertIcon = (iconType = '') => {
    if (iconType === 'weather') return AlertTriangle;
    if (iconType === 'bug') return Bug;
    return Bell;
};

const PriceRow = ({ crop, price, trend, trendDir, isLast }) => (
    <tr style={{ borderBottom: isLast ? 'none' : '1px solid var(--km-border)' }}>
        <td style={{ padding: '12px 14px', fontWeight: 600 }}>{crop}</td>
        <td style={{ padding: '12px 14px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{price}</td>
        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
            <span className={
                trendDir === 'up' ? 'km-badge km-badge-green'
                    : trendDir === 'down' ? 'km-badge km-badge-clay'
                        : 'km-badge km-badge-neutral'
            }>
                {trendDir === 'up' && <TrendingUp size={11} />}
                {trendDir === 'down' && <TrendingDown size={11} />}
                {trendDir === 'neutral' && <Minus size={11} />}
                {trend}
            </span>
        </td>
    </tr>
);

const FinanceCard = ({ title, amount, barPercent, barColor, change, changeColor, icon }) => (
    <div style={{
        backgroundColor: 'var(--km-surface-tint)',
        padding: '18px',
        borderRadius: '14px',
        border: '1px solid var(--km-border)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
    }}>
        <div style={{ position: 'absolute', top: '12px', right: '12px', opacity: 0.1 }}>
            {React.createElement(icon, { size: 40, color: changeColor })}
        </div>
        <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>{title}</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--km-ink)', marginBottom: '14px' }}>{amount}</div>
        </div>
        <div>
            <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--km-border)', borderRadius: '999px', marginBottom: '8px', overflow: 'hidden' }}>
                <div style={{ width: barPercent, height: '100%', backgroundColor: barColor, borderRadius: '999px' }}></div>
            </div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: changeColor }}>{change}</div>
        </div>
    </div>
);

const AlertRow = ({ title, desc, type, icon }) => {
    let iconBg = '#E0F2FE', bg = '#F5FAFF', border = '#DCEAF6', iconColor = 'var(--km-sky-700)';
    if (type === 'critical') {
        iconBg = '#FFEDD5';
        bg = '#FFF8F4';
        border = '#F6DDD0';
        iconColor = 'var(--km-terracotta-600)';
    } else if (type === 'warning') {
        iconBg = '#FEF3C7';
        bg = '#FFFDF4';
        border = '#F3E5BA';
        iconColor = 'var(--km-marigold-700)';
    }

    return (
        <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
            padding: '13px 14px',
            backgroundColor: bg,
            border: `1px solid ${border}`,
            borderRadius: '14px'
        }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', backgroundColor: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {React.createElement(icon, { size: 17, color: iconColor })}
            </div>
            <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--km-ink)' }}>{title}</div>
                <div style={{ fontSize: '0.79rem', color: 'var(--km-ink-secondary)', marginTop: '2px' }}>{desc}</div>
            </div>
        </div>
    );
};

export default Dashboard;
