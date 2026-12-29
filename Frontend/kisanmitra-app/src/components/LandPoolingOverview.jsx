import React from 'react';
import { toast } from 'sonner';
import { Users, TrendingUp, Truck, ArrowRight, Share2, Info } from 'lucide-react';
import ContourDivider from './krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';

const LandPoolingOverview = ({ onJoinClick, pools = [], onOpenDashboard }) => {
    const { t } = useLanguage();
    const totalAcres = pools.length > 0
        ? pools.reduce((sum, p) => sum + (Number(p.landSizeAcres) || 0), 0)
        : 150;
    const totalFarmers = pools.length > 0
        ? pools.reduce((sum, p) => sum + (Number(p.joinedCount) || 1), 0)
        : 12;

    const handleInvite = async () => {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(window.location.href);
        }
        toast.success(t('lpInviteCopied'));
    };

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '40px' }}>
            {/* Header row */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px', color: 'var(--km-leaf-700)', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        <Users size={15} /> {t('lpTag')}
                    </div>
                    <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>{t('lpTitle')}</h2>
                    <p style={{ fontSize: '0.94rem', color: 'var(--km-ink-secondary)', margin: '6px 0 0 0' }}>{t('lpSub')}</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {pools.length > 0 && onOpenDashboard && (
                        <button type="button" className="km-btn-primary" onClick={() => onOpenDashboard(pools[0])}>
                            {t('lpActivePool')} ({pools[0].currentStage || 'formation'})
                        </button>
                    )}
                    <button type="button" className="km-btn-secondary" onClick={handleInvite}>
                        <Share2 size={16} /> {t('lpInvite')}
                    </button>
                </div>
            </div>

            {/* Open metrics strip */}
            <div className="km-strip-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '24px', padding: '22px 0' }}>
                <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--km-ink-muted)' }}>{t('lpCollectiveStrength')}</div>
                    <div className="km-num" style={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1.05, marginTop: '6px' }}>{totalAcres}</div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--km-ink-secondary)', fontWeight: 600 }}>{t('lpAcresPooled')}</div>
                </div>
                <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--km-ink-muted)' }}>{t('lpActiveIn')}</div>
                    <div className="km-num" style={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1.05, marginTop: '6px', color: 'var(--km-leaf-700)' }}>{totalFarmers}</div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--km-ink-secondary)', fontWeight: 600 }}>{t('lpFarmersJoined')}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex' }}>
                        {['R', 'S', 'M'].map((initial, idx) => (
                            <div
                                key={initial}
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '999px',
                                    background: ['#1b1510', '#2f6f3e', '#b87800'][idx],
                                    color: '#f7f1e6',
                                    border: '2px solid #e9e0ce',
                                    marginLeft: idx === 0 ? 0 : '-10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.78rem',
                                    fontWeight: 800,
                                }}
                            >
                                {initial}
                            </div>
                        ))}
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--km-ink-secondary)' }}>
                        {t('lpActiveIn')} Rampur
                    </span>
                </div>
            </div>

            <ContourDivider />

            {/* Black-loam benefits & CTA plate */}
            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '26px 24px', margin: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px', borderBottom: '1px dashed rgba(243,236,224,0.18)', paddingBottom: '24px', marginBottom: '22px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f5b726', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '10px' }}>
                            <Truck size={15} /> {t('lpLogistics')}
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f7f1e6' }}>{t('lpBenefit1Title')}</h3>
                        <p style={{ margin: '8px 0 0 0', fontSize: '0.88rem', lineHeight: 1.55, color: 'rgba(243,236,224,0.72)' }}>{t('lpBenefit1Desc')}</p>
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8ce063', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '10px' }}>
                            <TrendingUp size={15} /> {t('lpMarketAccess')}
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f7f1e6' }}>{t('lpBenefit2Title')}</h3>
                        <p style={{ margin: '8px 0 0 0', fontSize: '0.88rem', lineHeight: 1.55, color: 'rgba(243,236,224,0.72)' }}>{t('lpBenefit2Desc')}</p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(245,183,38,0.14)', color: '#f5b726', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Info size={19} />
                        </div>
                        <div>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#f7f1e6' }}>{t('lpNextCycle')}</div>
                            <div style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.68)' }}>{t('lpNextCycleDesc')}</div>
                        </div>
                    </div>
                    <button type="button" className="km-btn-brass" style={{ padding: '11px 22px' }} onClick={onJoinClick}>
                        {t('lpJoinPoolBtn')} <ArrowRight size={17} />
                    </button>
                </div>
            </section>
        </div>
    );
};

export default LandPoolingOverview;
