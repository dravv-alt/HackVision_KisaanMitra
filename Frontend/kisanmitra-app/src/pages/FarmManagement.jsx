import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import BotanicalGlyph from '../components/krishi/BotanicalGlyph';
import ContourDivider from '../components/krishi/ContourDivider';

const FarmManagement = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();

    const stages = [
        {
            num: '01',
            title: t('planningStage'),
            desc: t('stagePlanningDesc'),
            cropName: 'wheat',
            cropStage: 'germination',
            status: 'ok',
            path: '/farm-management/planning',
        },
        {
            num: '02',
            title: t('farmingStage'),
            desc: t('stageFarmingDesc'),
            cropName: 'mustard',
            cropStage: 'flowering',
            status: 'warn',
            path: '/farm-management/farming',
        },
        {
            num: '03',
            title: t('postHarvest'),
            desc: t('stagePostHarvestDesc'),
            cropName: 'onion',
            cropStage: 'harvest',
            status: 'ok',
            path: '/farm-management/post-harvest',
        },
        {
            num: '04',
            title: t('farmingCalendar'),
            desc: t('stageCalendarDesc'),
            cropName: 'wheat',
            cropStage: 'vegetative',
            status: 'ok',
            path: '/farm-management/calendar',
        },
    ];

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', fontWeight: 800, margin: 0, lineHeight: 1.05 }}>
                        {t('farmLifecycleTitle')}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', fontSize: '0.96rem', color: 'var(--km-ink-secondary)', maxWidth: '580px' }}>
                        {t('farmLifecycleSub')}
                    </p>
                </div>

                <div className="km-strip-list">
                    {stages.map((stage, idx) => (
                        <button
                            key={stage.num}
                            type="button"
                            className="km-strip-row"
                            onClick={() => navigate(stage.path)}
                            style={{
                                width: '100%',
                                background: 'transparent',
                                borderLeft: 'none',
                                borderRight: 'none',
                                borderTop: 'none',
                                textAlign: 'left',
                                cursor: 'pointer',
                                display: 'grid',
                                gridTemplateColumns: '52px minmax(0, 1fr) auto',
                                gap: '16px',
                                alignItems: 'center',
                                padding: '20px 8px',
                            }}
                        >
                            <BotanicalGlyph
                                name={stage.cropName}
                                stage={stage.cropStage}
                                status={stage.status}
                                index={idx}
                                size={48}
                            />
                            <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                                    <span className="km-num" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--km-brass-700)' }}>
                                        {stage.num}
                                    </span>
                                    <span style={{ fontSize: '1.18rem', fontWeight: 800, color: 'var(--km-ink)' }}>
                                        {stage.title}
                                    </span>
                                </div>
                                <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: 'var(--km-ink-secondary)', maxWidth: '620px' }}>
                                    {stage.desc}
                                </p>
                            </div>
                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                color: 'var(--km-leaf-800)',
                                whiteSpace: 'nowrap',
                            }}>
                                {t('openStage')} <ArrowUpRight size={16} />
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            <ContourDivider />

            <section className="km-loam-plate">
                <div className="km-loam-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{t('activeCrops')}</h3>
                        <p style={{ margin: '4px 0 0 0', fontSize: '0.86rem', color: 'rgba(243,236,224,0.72)' }}>
                            {t('chipWaterSub')}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="km-btn-brass"
                        onClick={() => navigate('/active-crops')}
                    >
                        {t('openField')} →
                    </button>
                </div>
            </section>
        </div>
    );
};

export default FarmManagement;
