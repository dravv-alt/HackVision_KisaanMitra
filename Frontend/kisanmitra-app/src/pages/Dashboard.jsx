import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import BotanicalGlyph from '../components/krishi/BotanicalGlyph';
import FieldParcelMap from '../components/krishi/FieldParcelMap';
import WeatherHorizon from '../components/krishi/WeatherHorizon';
import ContourDivider from '../components/krishi/ContourDivider';
import CycleTicks from '../components/krishi/CycleTicks';
import FarmingCalendar from '../components/Calendar/FarmingCalendar';
import { cropHealthTone, detectWeatherMode, formatINR, formatLabel, localizeCrop, localizeStage } from '../utils/formatters';

const Dashboard = () => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [stats, setStats] = useState(null);
    const [finance, setFinance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedCropId, setSelectedCropId] = useState(null);
    const [alertOpen, setAlertOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [statsRes, financeRes] = await Promise.all([
                    fetch('/api/v1/dashboard/stats'),
                    fetch('/api/v1/dashboard/finance'),
                ]);
                const [statsData, financeData] = await Promise.all([
                    statsRes.json(),
                    financeRes.json(),
                ]);
                if (!cancelled) {
                    setStats(statsData);
                    setFinance(financeData);
                    const firstCrop = statsData?.active_crops_preview?.[0];
                    if (firstCrop?.id) setSelectedCropId(firstCrop.id);

                    const mode = detectWeatherMode(statsData?.weather);
                    const loc = statsData?.weather?.location;
                    const locationLabel = loc?.district || loc?.village || loc?.pincode || '';
                    window.dispatchEvent(new CustomEvent('kisanmitra:shell-meta', {
                        detail: { mode, locationLabel },
                    }));
                }
            } catch (error) {
                console.error('Failed to fetch dashboard data:', error);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    if (loading) {
        return (
            <div className="km-page-pad fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{t('namasteRamesh')}</div>
                <div style={{ fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>{t('gatheringPulse')}</div>
                <div className="km-skeleton" style={{ height: '120px', borderRadius: '14px' }} />
                <div className="km-skeleton" style={{ width: '78%' }} />
                <div className="km-skeleton" style={{ width: '54%' }} />
            </div>
        );
    }

    const activeCrops = stats?.active_crops_preview ?? [];
    const marketPrices = stats?.market_prices ?? [];
    const alerts = stats?.alerts_preview ?? [];
    const weatherMode = detectWeatherMode(stats?.weather);

    const revenueNum = Number(finance?.revenue ?? 0);
    const expensesNum = Number(finance?.expenses ?? 0);
    const netNum = revenueNum - expensesNum;
    const cashSum = Math.max(revenueNum + expensesNum, 1);
    const inPct = Math.round((revenueNum / cashSum) * 100);
    const outPct = 100 - inPct;
    const recentTx = Array.isArray(finance?.recent_transactions) ? finance.recent_transactions : [];

    const verdictLabel =
        weatherMode === 'monsoon' ? t('holdSpray')
            : weatherMode === 'heatwave' ? t('waterEarly')
                : t('sprayOk');

    const topAlert = alerts[0];

    const quickChips = [
        { id: 'doctor', top: t('chipDoctorTop'), sub: t('chipDoctorSub'), arrow: '↗', path: '/farm-management/farming', primary: true },
        { id: 'crops', top: t('chipWaterTop'), sub: t('chipWaterSub'), arrow: '↗', path: '/active-crops' },
        { id: 'expense', top: t('chipExpenseTop'), sub: t('chipExpenseSub'), arrow: '+', path: '/finance' },
        { id: 'mandi', top: t('chipMandiTop'), sub: t('chipMandiSub'), arrow: '↗', path: '/farm-management/post-harvest' },
    ];

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Upper Sky Command Desk: compact 2-column composition */}
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '18px' }}>
                <section
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                        gap: '24px',
                        alignItems: 'start',
                        paddingTop: '2px',
                    }}
                >
                    {/* Left Column: Greeting + Field Parcel Map + Action Chips + Alert */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
                        <div>
                            <div style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--km-leaf-800)' }}>
                                {t('namasteRamesh')}
                            </div>
                            <h1 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)', fontWeight: 800, lineHeight: 1.04, margin: '2px 0 0 0' }}>
                                {t('farmHeadline')}
                            </h1>
                        </div>

                        <FieldParcelMap
                            crops={activeCrops}
                            selectedId={selectedCropId}
                            onSelect={setSelectedCropId}
                            label={t('fieldMap')}
                            hint={t('tapPlot')}
                            emptyText={t('noCropsYet')}
                            healthyLabel={t('healthy')}
                            watchLabel={t('needsWatch')}
                        />

                        {/* Integrated Quick Action Chips */}
                        <div className="km-chip-row" style={{ gap: '8px' }}>
                            {quickChips.map((chip) => (
                                <button
                                    key={chip.id}
                                    type="button"
                                    className={`km-action-chip ${chip.primary ? 'primary' : ''}`}
                                    onClick={() => navigate(chip.path)}
                                    style={{ padding: '10px 13px' }}
                                >
                                    <div>
                                        <div style={{ fontSize: '0.88rem', fontWeight: 700, lineHeight: 1.08 }}>{chip.top}</div>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.72, marginTop: '2px' }}>{chip.sub}</div>
                                    </div>
                                    <span className="km-num" style={{ fontSize: '0.78rem', opacity: 0.7 }}>{chip.arrow}</span>
                                </button>
                            ))}
                        </div>

                        {/* Compact Obsidian Alert Ticker */}
                        {topAlert ? (
                            <div
                                className="km-sonar"
                                role="button"
                                tabIndex={0}
                                onClick={() => setAlertOpen((v) => !v)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setAlertOpen((v) => !v); }}
                                style={{ cursor: 'pointer', padding: '10px 13px' }}
                            >
                                <div className="km-sonar-ring" aria-hidden="true">
                                    <span className="km-sonar-core" />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>{topAlert.title}</div>
                                    <AnimatePresence initial={false}>
                                        {alertOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                transition={{ duration: 0.2 }}
                                                style={{ overflow: 'hidden', fontSize: '0.76rem', color: 'rgba(243,236,224,0.76)', marginTop: '3px' }}
                                            >
                                                {topAlert.desc}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                                <span
                                    style={{
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        padding: '3px 7px',
                                        borderRadius: '4px',
                                        background: topAlert.type === 'critical' ? '#c8431b' : '#e59c0b',
                                        color: topAlert.type === 'critical' ? '#fff' : '#1b1510',
                                        flexShrink: 0,
                                    }}
                                >
                                    {topAlert.type === 'critical' ? t('urgent') : t('watch')}
                                </span>
                            </div>
                        ) : (
                            <div style={{ fontSize: '0.82rem', color: 'var(--km-ink-secondary)' }}>{t('allClearAlerts')}</div>
                        )}
                    </div>

                    {/* Right Column: Live Weather + Standing Crops side-by-side in the hero */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
                        <WeatherHorizon
                            weather={stats?.weather}
                            mode={weatherMode}
                            verdictLabel={verdictLabel}
                            rainLabel={t('rainChance')}
                            weatherFallback={t('weatherFallback')}
                        />

                        <div>
                            <div className="km-section-head" style={{ marginBottom: '6px' }}>
                                <span>{t('standingCrops')}</span>
                                <button
                                    type="button"
                                    onClick={() => navigate('/active-crops')}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--km-leaf-800)',
                                        fontSize: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {t('openField')} →
                                </button>
                            </div>

                            <div className="km-strip-list">
                                {activeCrops.length > 0 ? activeCrops.slice(0, 4).map((crop, idx) => {
                                    const id = crop.id || idx;
                                    const isOpen = selectedCropId === id;
                                    const tone = cropHealthTone(crop.status || crop.statusColor);
                                    const isWarn = tone === 'warn' || crop.statusColor === 'yellow' || crop.statusColor === 'orange';
                                    const progressGuess = /harvest|ripen/i.test(crop.status) ? 92
                                        : /flower|fruit/i.test(crop.status) ? 62
                                            : /sow|germ/i.test(crop.status) ? 18 : 42;

                                    return (
                                        <div
                                            key={id}
                                            className={`km-strip-row ${isOpen ? 'selected' : ''}`}
                                            onClick={() => setSelectedCropId(isOpen ? null : id)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <div style={{
                                                display: 'grid',
                                                gridTemplateColumns: '42px minmax(0, 1fr) auto',
                                                gap: '12px',
                                                alignItems: 'center',
                                                padding: '10px 4px',
                                            }}>
                                                <BotanicalGlyph
                                                    stage={crop.status}
                                                    status={isWarn ? 'warn' : 'ok'}
                                                    name={crop.name}
                                                    index={idx}
                                                    size={38}
                                                />
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ fontSize: '0.96rem', fontWeight: 700, display: 'flex', alignItems: 'baseline', gap: '7px', flexWrap: 'wrap' }}>
                                                        <span>{localizeCrop(crop.name, language)}</span>
                                                        {crop.area_acres && (
                                                            <span style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--km-ink-muted)' }}>
                                                                {crop.area_acres} {t('acre')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div style={{ fontSize: '0.74rem', color: 'var(--km-ink-secondary)', marginBottom: '5px' }}>
                                                        {localizeStage(crop.status, language)}
                                                    </div>
                                                    <CycleTicks value={progressGuess} max={100} tone={isWarn ? 'warn' : 'ok'} ticks={16} />
                                                </div>
                                                <div style={{ textAlign: 'right', fontSize: '0.74rem', fontWeight: 700, color: isWarn ? 'var(--km-clay-700)' : 'var(--km-leaf-800)', whiteSpace: 'nowrap' }}>
                                                    {isWarn ? t('needsWatch') : t('healthy')}
                                                </div>
                                            </div>

                                            <AnimatePresence initial={false}>
                                                {isOpen && (
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                                        style={{ overflow: 'hidden' }}
                                                    >
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'center',
                                                            flexWrap: 'wrap',
                                                            gap: '8px',
                                                            padding: '2px 6px 10px 58px',
                                                            fontSize: '0.8rem',
                                                            color: 'var(--km-ink-secondary)',
                                                        }}>
                                                            <span>{crop.planted || localizeStage(crop.status, language)}</span>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => { e.stopPropagation(); navigate('/farm-management/farming'); }}
                                                                style={{
                                                                    padding: '5px 12px',
                                                                    borderRadius: '999px',
                                                                    border: 'none',
                                                                    background: 'var(--km-loam-900)',
                                                                    color: 'var(--km-brass-500)',
                                                                    fontSize: '0.74rem',
                                                                    fontWeight: 700,
                                                                    cursor: 'pointer',
                                                                }}
                                                            >
                                                                {t('chipDoctorTop')} →
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                }) : (
                                    <div style={{ padding: '14px 4px', fontSize: '0.88rem', color: 'var(--km-ink-secondary)' }}>
                                        {t('noCropsYet')}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* 3-Layer Topographic Contour Ridge */}
            <ContourDivider />

            {/* Carved Black-Loam Plate: Bahi-Khata + APMC Mandi + Today's Agenda side-by-side */}
            <section className="km-loam-plate" style={{ padding: '26px 24px 36px' }}>
                <div className="km-loam-inner">
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '26px',
                        alignItems: 'start',
                    }}>
                        {/* Col 1: Bahi-Khata Cash Drum */}
                        <div>
                            <div className="km-section-head">
                                <span>{t('bahiCash')}</span>
                                <button
                                    type="button"
                                    onClick={() => navigate('/finance')}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--km-brass-500)',
                                        fontSize: '0.76rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {t('fullLedger')} →
                                </button>
                            </div>

                            <div className="km-num" style={{ fontSize: '1.85rem', fontWeight: 700, color: '#f7f1e6', letterSpacing: '-0.04em' }}>
                                {netNum >= 0 ? '+' : '−'}{formatINR(netNum)}
                            </div>

                            <div style={{ display: 'flex', height: '14px', gap: '3px', margin: '10px 0 8px 0', overflow: 'hidden', borderRadius: '4px' }}>
                                <div style={{ flex: Math.max(inPct, 4), background: '#4e9a3f', borderRadius: '3px' }} />
                                <div style={{ flex: Math.max(outPct, 4), background: '#c8431b', borderRadius: '3px' }} />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'rgba(243,236,224,0.72)' }}>
                                <span>{t('cashIn')} <strong className="km-num" style={{ fontSize: '0.7rem' }}>{formatINR(revenueNum)}</strong></span>
                                <span>{t('cashOut')} <strong className="km-num" style={{ fontSize: '0.7rem' }}>{formatINR(expensesNum)}</strong></span>
                            </div>

                            {recentTx.length > 0 && (
                                <div style={{
                                    marginTop: '12px',
                                    paddingTop: '10px',
                                    borderTop: '1px dashed rgba(243,236,224,0.2)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px',
                                }}>
                                    {recentTx.slice(0, 3).map((tx, i) => {
                                        const isInc = /inc|credit|आय/i.test(String(tx.type || ''));
                                        return (
                                            <div key={tx.id || i} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '0.8rem' }}>
                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'rgba(243,236,224,0.82)' }}>
                                                    {formatLabel(tx.description || tx.category || 'Entry')}
                                                </span>
                                                <span className="km-num" style={{ fontSize: '0.7rem', fontWeight: 700, color: isInc ? '#8ce063' : '#ff7a52', flexShrink: 0 }}>
                                                    {isInc ? '+' : '−'}{formatINR(tx.amount)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Col 2: APMC Mandi Rates */}
                        <div>
                            <div className="km-section-head">
                                <span>{t('mandiRates')}</span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'rgba(243,236,224,0.62)' }}>
                                    {marketPrices.length > 0 ? t('liveFeed') : t('idleFeed')}
                                </span>
                            </div>

                            {marketPrices.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {marketPrices.slice(0, 5).map((price) => (
                                        <div
                                            key={price.id}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '10px',
                                                paddingBottom: '7px',
                                                borderBottom: '1px dashed rgba(243,236,224,0.2)',
                                                fontSize: '0.85rem',
                                            }}
                                        >
                                            <span style={{ fontWeight: 700 }}>{localizeCrop(price.crop, language)}</span>
                                            <span className="km-num" style={{ fontSize: '0.72rem' }}>
                                                {price.price}{' '}
                                                <span style={{
                                                    fontWeight: 700,
                                                    color: price.trendDir === 'up' ? '#8ce063' : price.trendDir === 'down' ? '#ff7a52' : 'rgba(243,236,224,0.6)',
                                                }}>
                                                    {price.trendDir === 'up' ? '▲' : price.trendDir === 'down' ? '▼' : '─'} {price.trend}
                                                </span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div style={{
                                    padding: '14px 0',
                                    borderTop: '1px dashed rgba(243,236,224,0.22)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px',
                                    alignItems: 'flex-start',
                                }}>
                                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('mandiIdleTitle')}</div>
                                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(243,236,224,0.72)' }}>
                                        {t('mandiIdleDesc')}
                                    </p>
                                    <button
                                        type="button"
                                        className="km-btn-brass"
                                        onClick={() => navigate('/farm-management/post-harvest')}
                                    >
                                        {t('openMarketGuide')} →
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Col 3: Integrated Compact Today's Tasks Agenda */}
                        <div>
                            <FarmingCalendar
                                compact={true}
                                onOpenCalendar={() => navigate('/farm-management/calendar')}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Dashboard;
