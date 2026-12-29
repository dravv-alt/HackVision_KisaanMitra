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
            {/* Upper Sky + Standing Crop Surface */}
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Opening Horizon Stage: Surveyed Field Map + Live Weather */}
                <section
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                        gap: '26px',
                        alignItems: 'end',
                        paddingTop: '4px',
                    }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
                        <div>
                            <div style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--km-leaf-800)' }}>
                                {t('namasteRamesh')}
                            </div>
                            <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)', fontWeight: 800, lineHeight: 1.04, margin: '4px 0 0 0' }}>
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
                    </div>

                    <WeatherHorizon
                        weather={stats?.weather}
                        mode={weatherMode}
                        verdictLabel={verdictLabel}
                        rainLabel={t('rainChance')}
                        weatherFallback={t('weatherFallback')}
                    />
                </section>

                {/* Open Tactile Action Chips */}
                <section className="km-chip-row">
                    {quickChips.map((chip) => (
                        <button
                            key={chip.id}
                            type="button"
                            className={`km-action-chip ${chip.primary ? 'primary' : ''}`}
                            onClick={() => navigate(chip.path)}
                        >
                            <div>
                                <div style={{ fontSize: '0.94rem', fontWeight: 700, lineHeight: 1.08 }}>{chip.top}</div>
                                <div style={{ fontSize: '0.73rem', opacity: 0.72, marginTop: '2px' }}>{chip.sub}</div>
                            </div>
                            <span className="km-num" style={{ fontSize: '0.82rem', opacity: 0.7 }}>{chip.arrow}</span>
                        </button>
                    ))}
                </section>

                {/* Expandable Obsidian Sonar Alert Ticker */}
                {topAlert ? (
                    <div
                        className="km-sonar"
                        role="button"
                        tabIndex={0}
                        onClick={() => setAlertOpen((v) => !v)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setAlertOpen((v) => !v); }}
                        style={{ cursor: 'pointer' }}
                    >
                        <div className="km-sonar-ring" aria-hidden="true">
                            <span className="km-sonar-core" />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff' }}>{topAlert.title}</div>
                            <AnimatePresence initial={false}>
                                {alertOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.22 }}
                                        style={{ overflow: 'hidden', fontSize: '0.78rem', color: 'rgba(243,236,224,0.76)', marginTop: '3px' }}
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
                                padding: '4px 8px',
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
                    <div style={{ fontSize: '0.86rem', color: 'var(--km-ink-secondary)' }}>{t('allClearAlerts')}</div>
                )}

                {/* Standing Crops Strips */}
                <section>
                    <div className="km-section-head">
                        <span>{t('standingCrops')}</span>
                        <button
                            type="button"
                            onClick={() => navigate('/active-crops')}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--km-leaf-800)',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                            }}
                        >
                            {t('openField')} →
                        </button>
                    </div>

                    <div className="km-strip-list">
                        {activeCrops.length > 0 ? activeCrops.map((crop, idx) => {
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
                                        gridTemplateColumns: '48px minmax(0, 1fr) auto',
                                        gap: '14px',
                                        alignItems: 'center',
                                        padding: '15px 6px',
                                    }}>
                                        <BotanicalGlyph
                                            stage={crop.status}
                                            status={isWarn ? 'warn' : 'ok'}
                                            name={crop.name}
                                            index={idx}
                                        />
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                                                <span>{localizeCrop(crop.name, language)}</span>
                                                {crop.area_acres && (
                                                    <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--km-ink-muted)' }}>
                                                        {crop.area_acres} {t('acre')}
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '0.78rem', color: 'var(--km-ink-secondary)', marginBottom: '7px' }}>
                                                {localizeStage(crop.status, language)}
                                            </div>
                                            <CycleTicks value={progressGuess} max={100} tone={isWarn ? 'warn' : 'ok'} />
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{
                                                fontSize: '0.76rem',
                                                fontWeight: 700,
                                                color: isWarn ? 'var(--km-clay-700)' : 'var(--km-leaf-800)',
                                            }}>
                                                {isWarn ? t('needsWatch') : t('healthy')}
                                            </div>
                                        </div>
                                    </div>

                                    <AnimatePresence initial={false}>
                                        {isOpen && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                                style={{ overflow: 'hidden' }}
                                            >
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    flexWrap: 'wrap',
                                                    gap: '12px',
                                                    padding: '2px 8px 15px 68px',
                                                    fontSize: '0.84rem',
                                                    color: 'var(--km-ink-secondary)',
                                                }}>
                                                    <span>{crop.planted || localizeStage(crop.status, language)}</span>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); navigate('/farm-management/farming'); }}
                                                        style={{
                                                            padding: '6px 13px',
                                                            borderRadius: '999px',
                                                            border: 'none',
                                                            background: 'var(--km-loam-900)',
                                                            color: 'var(--km-brass-500)',
                                                            fontSize: '0.76rem',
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
                            <div style={{ padding: '20px 6px', fontSize: '0.9rem', color: 'var(--km-ink-secondary)' }}>
                                {t('noCropsYet')}
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {/* 3-Layer Topographic Contour Ridge */}
            <ContourDivider />

            {/* Carved Black-Loam Subterranean Plate: Bahi-Khata Cash Drum + APMC Mandi Rates */}
            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                        gap: '32px',
                    }}>
                        {/* Bahi-Khata Cash Drum */}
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
                                        fontSize: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {t('fullLedger')} →
                                </button>
                            </div>

                            <div className="km-num" style={{ fontSize: '2rem', fontWeight: 700, color: '#f7f1e6', letterSpacing: '-0.04em' }}>
                                {netNum >= 0 ? '+' : '−'}{formatINR(netNum)}
                            </div>

                            <div style={{ display: 'flex', height: '16px', gap: '3px', margin: '12px 0 9px 0' }}>
                                <motion.div
                                    animate={{ width: `${inPct}%` }}
                                    transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                    style={{ background: '#4e9a3f', borderRadius: '3px', minWidth: '6px' }}
                                />
                                <motion.div
                                    animate={{ width: `${outPct}%` }}
                                    transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                    style={{ background: '#c8431b', borderRadius: '3px', minWidth: '6px' }}
                                />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'rgba(243,236,224,0.72)' }}>
                                <span>{t('cashIn')} <strong className="km-num" style={{ fontSize: '0.72rem' }}>{formatINR(revenueNum)}</strong></span>
                                <span>{t('cashOut')} <strong className="km-num" style={{ fontSize: '0.72rem' }}>{formatINR(expensesNum)}</strong></span>
                            </div>

                            {recentTx.length > 0 && (
                                <div style={{
                                    marginTop: '14px',
                                    paddingTop: '10px',
                                    borderTop: '1px dashed rgba(243,236,224,0.2)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px',
                                }}>
                                    {recentTx.slice(0, 3).map((tx, i) => {
                                        const isInc = /inc|credit|आय/i.test(String(tx.type || ''));
                                        return (
                                            <div key={tx.id || i} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '0.82rem' }}>
                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'rgba(243,236,224,0.82)' }}>
                                                    {formatLabel(tx.description || tx.category || 'Entry')}
                                                </span>
                                                <span className="km-num" style={{ fontSize: '0.72rem', fontWeight: 700, color: isInc ? '#8ce063' : '#ff7a52', flexShrink: 0 }}>
                                                    {isInc ? '+' : '−'}{formatINR(tx.amount)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* APMC Mandi Rates */}
                        <div>
                            <div className="km-section-head">
                                <span>{t('mandiRates')}</span>
                                <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'rgba(243,236,224,0.62)' }}>
                                    {marketPrices.length > 0 ? t('liveFeed') : t('idleFeed')}
                                </span>
                            </div>

                            {marketPrices.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                                    {marketPrices.map((price) => (
                                        <div
                                            key={price.id}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '10px',
                                                paddingBottom: '8px',
                                                borderBottom: '1px dashed rgba(243,236,224,0.2)',
                                                fontSize: '0.88rem',
                                            }}
                                        >
                                            <span style={{ fontWeight: 700 }}>{localizeCrop(price.crop, language)}</span>
                                            <span className="km-num" style={{ fontSize: '0.74rem' }}>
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
                                    padding: '18px 0',
                                    borderTop: '1px dashed rgba(243,236,224,0.22)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px',
                                    alignItems: 'flex-start',
                                }}>
                                    <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{t('mandiIdleTitle')}</div>
                                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'rgba(243,236,224,0.72)', maxWidth: '340px' }}>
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
                    </div>

                    {/* Compact Farm Calendar resting cleanly inside the loam plate */}
                    <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid rgba(243,236,224,0.14)' }}>
                        <FarmingCalendar compact={true} onOpenCalendar={() => navigate('/farm-management/calendar')} />
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Dashboard;
