import React, { useState } from 'react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Handshake, Truck, DollarSign, TrendingUp, Calendar, AlertTriangle, UserPlus, Gavel, Share2 } from 'lucide-react';
import ContourDivider from './krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';
import { localizeCrop, localizeStatus } from '../utils/formatters';

const POOL_STAGE_KEYS = [
    { key: 'formation', labelKey: 'apStageFormation', icon: Check },
    { key: 'aggregation', labelKey: 'apStageAggregation', icon: Check },
    { key: 'negotiation', labelKey: 'apStageNegotiation', icon: Handshake },
    { key: 'logistics', labelKey: 'apStageLogistics', icon: Truck },
    { key: 'payment', labelKey: 'apStagePayment', icon: DollarSign },
];

const STAGE_PROGRESS = {
    formation: 20,
    aggregation: 40,
    negotiation: 60,
    logistics: 80,
    payment: 100,
};

const ActivePoolDashboard = ({ pool, onBack, onAdvanceStage }) => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [showBids, setShowBids] = useState(false);
    const [advancing, setAdvancing] = useState(false);

    const currentStageKey = (pool?.currentStage || 'negotiation').toLowerCase();
    const currentIdx = Math.max(0, POOL_STAGE_KEYS.findIndex((s) => s.key === currentStageKey));
    const progressPct = STAGE_PROGRESS[POOL_STAGE_KEYS[currentIdx]?.key] || 60;
    const nextStage = currentIdx < POOL_STAGE_KEYS.length - 1 ? POOL_STAGE_KEYS[currentIdx + 1] : null;

    const handleShare = async () => {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(window.location.href);
        }
        toast.success(t('apLinkCopied'));
    };

    const handleAdvanceClick = async () => {
        if (!nextStage || !onAdvanceStage || !pool?.requestId) return;
        setAdvancing(true);
        try {
            await onAdvanceStage(pool.requestId, nextStage.key);
        } finally {
            setAdvancing(false);
        }
    };

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '48px' }}>
            {/* Header */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                    type="button"
                    onClick={onBack}
                    className="km-btn-secondary"
                    style={{ width: 'fit-content', padding: '7px 13px', fontSize: '0.8rem' }}
                >
                    <ArrowLeft size={15} /> {t('apBackPools')}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '14px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                            <span className="km-badge km-badge-green">{pool?.status ? localizeStatus(pool.status, language) : t('apActiveGroup')}</span>
                            <span style={{ fontSize: '0.84rem', color: 'var(--km-ink-secondary)', fontWeight: 600 }}>
                                {localizeCrop(pool?.cropPreference || pool?.crop || 'wheat', language)} {t('apCollective')}
                            </span>
                        </div>
                        <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', fontWeight: 800 }}>
                            {pool?.name || 'Ludhiana Wheat Pool #24'}
                        </h1>
                    </div>
                    <button type="button" className="km-btn-secondary" onClick={handleShare} aria-label={t('lpInvite')}>
                        <Share2 size={16} />
                    </button>
                </div>
            </div>

            {/* Horizontal Stage Stepper */}
            <div style={{ overflowX: 'auto', padding: '14px 0', borderTop: '1px solid var(--km-border)', borderBottom: '1px solid var(--km-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', minWidth: '520px', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '18px', left: '20px', right: '20px', height: '3px', background: 'rgba(27,21,16,0.14)', zIndex: 0 }}>
                        <div style={{ width: `${progressPct}%`, height: '100%', background: '#2f6f3e', transition: 'width 0.3s ease' }} />
                    </div>
                    {POOL_STAGE_KEYS.map((stage, idx) => {
                        const active = idx <= currentIdx;
                        return (
                            <div key={stage.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '7px', zIndex: 1 }}>
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '999px',
                                    background: active ? '#1b1510' : '#ebe2cf',
                                    color: active ? '#f5b726' : 'var(--km-ink-muted)',
                                    border: active ? '2px solid #f5b726' : '1px solid var(--km-border-strong)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    {React.createElement(stage.icon, { size: 17 })}
                                </div>
                                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: active ? 'var(--km-ink)' : 'var(--km-ink-muted)' }}>
                                    {t(stage.labelKey)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <ContourDivider />

            {/* Black-Loam Control Plate */}
            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '26px 24px', margin: 0, display: 'flex', flexDirection: 'column', gap: '26px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '24px', borderBottom: '1px dashed rgba(243,236,224,0.18)', paddingBottom: '24px' }}>
                    {/* Stage */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#f5b726' }}>
                            {t('apInProgress')} · {t('apStageLabel')}
                        </div>
                        <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f7f1e6' }}>{t(POOL_STAGE_KEYS[currentIdx].labelKey)}</div>
                        <div style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)' }}>{t('apStageDesc')}</div>
                        <div className="km-num" style={{ fontSize: '0.74rem', color: 'rgba(243,236,224,0.62)' }}>
                            {t('apProgress')}: {progressPct}% {t('apComplete')}
                        </div>
                        {nextStage && pool?.requestId && (
                            <button type="button" className="km-btn-brass" disabled={advancing} onClick={handleAdvanceClick} style={{ width: 'fit-content', marginTop: '4px' }}>
                                {advancing ? t('apUpdating') : `${t('apAdvanceTo')} ${t(nextStage.labelKey)}`}
                            </button>
                        )}
                    </div>

                    {/* Price Target */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#8ce063' }}>
                            <TrendingUp size={14} /> {t('apVsMarket')}
                        </div>
                        <div>
                            <span className="km-num" style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f5b726' }}>₹2,100</span>
                            <span style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.65)' }}> {t('apPerQuintal')}</span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)' }}>
                            {t('apHighestBid')} <strong style={{ color: '#f7f1e6' }}>₹2,050/q</strong> (Reliance Retail)
                        </div>
                        <button type="button" className="km-btn-ghost-loam" style={{ width: 'fit-content', marginTop: '4px' }} onClick={() => setShowBids((c) => !c)}>
                            {t('apViewBids')}
                        </button>
                    </div>

                    {/* Next Action */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#ff7a52' }}>
                            {t('apActionNeeded')} · {t('apNextAction')}
                        </div>
                        <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#f7f1e6' }}>{t('apTransportBooking')}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: '#f5b726', fontWeight: 700 }}>
                            <Calendar size={14} /> Oct 30
                        </div>
                        <button type="button" className="km-btn-brass" style={{ width: 'fit-content', marginTop: '4px' }} onClick={() => navigate('/farm-management/post-harvest')}>
                            {t('apReviewLogistics')}
                        </button>
                    </div>
                </div>

                {showBids && (
                    <div style={{ borderBottom: '1px dashed rgba(243,236,224,0.18)', paddingBottom: '20px' }}>
                        <div className="km-section-head">
                            <span>{t('apLiveBids')}</span>
                        </div>
                        {[
                            { buyer: 'Reliance Retail', bid: '₹2,050/q' },
                            { buyer: 'Local Trader', bid: '₹2,020/q' },
                            { buyer: 'AgriMart', bid: '₹2,010/q' },
                        ].map((bid) => (
                            <div key={bid.buyer} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px dashed rgba(243,236,224,0.12)' }}>
                                <span style={{ fontWeight: 700 }}>{bid.buyer}</span>
                                <span className="km-num" style={{ color: '#f5b726', fontWeight: 700 }}>{bid.bid}</span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Activity & Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '28px' }}>
                    <div>
                        <div className="km-section-head"><span>{t('apRecentActivity')}</span></div>
                        {[
                            { icon: Gavel, color: '#f5b726', titleKey: 'apBidReceived', sub: 'Reliance Retail — ₹2,050/q' },
                            { icon: AlertTriangle, color: '#ff7a52', titleKey: 'apQualityCheck', sub: 'Lot #4' },
                            { icon: UserPlus, color: '#8ce063', titleKey: 'apMemberJoined', sub: 'Ramesh Singh · 50q' },
                        ].map((item) => (
                            <div key={item.titleKey} style={{ display: 'flex', gap: '12px', padding: '11px 0', borderBottom: '1px dashed rgba(243,236,224,0.14)' }}>
                                {React.createElement(item.icon, { size: 17, color: item.color, style: { flexShrink: 0, marginTop: '2px' } })}
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t(item.titleKey)}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'rgba(243,236,224,0.65)' }}>{item.sub}</div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div>
                        <div className="km-section-head"><span>{t('apPoolSummary')}</span></div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px dashed rgba(243,236,224,0.14)' }}>
                                <span style={{ color: 'rgba(243,236,224,0.68)', fontSize: '0.88rem' }}>{t('apTotalScope')}</span>
                                <span className="km-num" style={{ fontWeight: 700 }}>{pool?.totalLand || (pool?.landSizeAcres ? `${pool.landSizeAcres} Acres` : '450 q')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px dashed rgba(243,236,224,0.14)' }}>
                                <span style={{ color: 'rgba(243,236,224,0.68)', fontSize: '0.88rem' }}>{t('apParticipants')}</span>
                                <span className="km-num" style={{ fontWeight: 700 }}>{pool?.joinedCount || pool?.participants?.length || 15}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px dashed rgba(243,236,224,0.14)' }}>
                                <span style={{ color: 'rgba(243,236,224,0.68)', fontSize: '0.88rem' }}>{t('apDistrict')}</span>
                                <span style={{ fontWeight: 700 }}>{pool?.location || pool?.district || 'Ludhiana'}</span>
                            </div>
                            <p style={{ margin: '6px 0 0 0', fontSize: '0.82rem', fontStyle: 'italic', color: 'rgba(243,236,224,0.62)' }}>
                                {t('apSummaryQuote')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default ActivePoolDashboard;
