import React from 'react';
import { ChevronRight, MapPin, Users, Calendar, Mic, FileText, Download, Check } from 'lucide-react';
import MapComponent from './MapComponent';
import ContourDivider from './krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';

const LandPoolDetails = ({ pool, onBack, onJoin, joining = false }) => {
    const { t } = useLanguage();
    const memberCount = pool?.joinedCount || pool?.participants?.length || 8;
    const totalLand = pool?.totalLand || (pool?.landSizeAcres ? `${pool.landSizeAcres} Acres` : '60 Bigha');
    const stageLabel = (pool?.currentStage || 'formation').replace('_', ' ');
    const statusLabel = (pool?.status || 'open').toUpperCase();

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '48px' }}>
            {/* Breadcrumb */}
            <nav style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: 'var(--km-ink-secondary)' }}>
                <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--km-ink-secondary)', cursor: 'pointer', fontWeight: 600 }}>
                    {t('lpBreadcrumbPools')}
                </button>
                <ChevronRight size={15} />
                <span style={{ color: 'var(--km-leaf-700)', fontWeight: 700 }}>{t('lpBreadcrumbDetails')}</span>
            </nav>

            {/* Open Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ maxWidth: '640px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        <span className="km-badge km-badge-marigold">{statusLabel} · {stageLabel}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.84rem', color: 'var(--km-ink-secondary)' }}>
                            <MapPin size={14} /> {pool.location || pool.district || 'Ludhiana, Punjab'}
                        </span>
                    </div>
                    <h1 style={{ margin: 0, fontSize: 'clamp(1.7rem, 3vw, 2.35rem)', fontWeight: 800, lineHeight: 1.05 }}>
                        {pool.name || 'Unity Wheat Collective'}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.95rem', color: 'var(--km-ink-secondary)', lineHeight: 1.55 }}>
                        {t('lpAboutBody')}
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button type="button" className="km-btn-primary" disabled={joining || statusLabel === 'CLOSED'} onClick={onJoin}>
                        <Users size={16} /> {joining ? t('lpJoining') : t('lpJoinGroup')}
                    </button>
                    <button type="button" className="km-btn-secondary" onClick={() => window.dispatchEvent(new Event('kisanmitra:open-voice'))}>
                        <Mic size={16} /> {t('lpAskVoice')}
                    </button>
                </div>
            </div>

            {/* Open stats strip */}
            <div className="km-strip-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px', padding: '18px 0' }}>
                <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--km-ink-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Users size={13} /> {t('lpMemberCount')}
                    </div>
                    <div className="km-num" style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '4px' }}>{memberCount}</div>
                </div>
                <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--km-ink-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={13} /> {t('lpCombinedAcreage')}
                    </div>
                    <div className="km-num" style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '4px' }}>{totalLand}</div>
                </div>
                <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--km-ink-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Calendar size={13} /> {t('lpCurrentStage')}
                    </div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '4px', textTransform: 'capitalize', color: 'var(--km-leaf-700)' }}>{stageLabel}</div>
                </div>
            </div>

            <ContourDivider />

            {/* Black-Loam Details & Map Plate */}
            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '26px 24px', margin: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '28px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        <div className="km-section-head">
                            <span>{t('lpAboutGroup')}</span>
                            <span className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726' }}>{t('lpSeasonOverlay')}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: 'rgba(243,236,224,0.78)' }}>
                            <strong style={{ color: '#f7f1e6' }}>{t('lpRequirementsLabel')} </strong>
                            {t('lpRequirementsBody')}
                        </p>

                        <div style={{ borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(243,236,224,0.18)' }}>
                            <MapComponent
                                lat={30.9010}
                                lon={75.8573}
                                height="200px"
                                zoom={14}
                                markers={[{ lat: 30.9010, lon: 75.8573, popupText: pool.name || 'Pooled Land Area' }]}
                            />
                        </div>

                        <div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.58)', marginBottom: '10px' }}>
                                {t('lpCurrentMembers')}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ display: 'flex' }}>
                                    {['RS', 'AK', 'SK', 'GS'].map((initials, i) => (
                                        <div
                                            key={initials}
                                            style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '999px',
                                                background: i % 2 === 0 ? '#2f6f3e' : '#b87800',
                                                color: '#f7f1e6',
                                                border: '2px solid #1b1510',
                                                marginLeft: i === 0 ? 0 : '-10px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '0.76rem',
                                                fontWeight: 800,
                                            }}
                                        >
                                            {initials}
                                        </div>
                                    ))}
                                </div>
                                <span style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.7)' }}>
                                    +4 {t('lpOthersJoined')}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ borderBottom: '1px dashed rgba(243,236,224,0.18)', paddingBottom: '18px' }}>
                            <h3 style={{ margin: '0 0 6px 0', fontSize: '1.15rem', fontWeight: 800, color: '#f7f1e6' }}>{t('lpInterested')}</h3>
                            <p style={{ margin: '0 0 14px 0', fontSize: '0.85rem', color: 'rgba(243,236,224,0.68)' }}>{t('lpInterestedSub')}</p>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                <Check size={17} color="#f5b726" style={{ flexShrink: 0, marginTop: '2px' }} />
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#f7f1e6' }}>{t('lpSecureContract')}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'rgba(243,236,224,0.65)' }}>{t('lpSecureContractDesc')}</div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.58)', marginBottom: '10px' }}>
                                {t('lpDocs')}
                            </div>
                            {[
                                { name: 'By-Laws.pdf', size: '2.4 MB' },
                                { name: 'Agreement_Draft.docx', size: '1.1 MB' },
                            ].map((doc) => (
                                <div
                                    key={doc.name}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px 0',
                                        borderBottom: '1px dashed rgba(243,236,224,0.14)',
                                    }}
                                >
                                    <FileText size={18} color="#f5b726" />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{doc.name}</div>
                                        <div className="km-num" style={{ fontSize: '0.72rem', color: 'rgba(243,236,224,0.55)' }}>{doc.size}</div>
                                    </div>
                                    <Download size={16} color="rgba(243,236,224,0.55)" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default LandPoolDetails;
