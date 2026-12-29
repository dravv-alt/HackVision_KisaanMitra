import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Tractor, Warehouse, ArrowRight, CalendarClock } from 'lucide-react';
import SpotlightCard from '../components/ui/SpotlightCard';
import BlurText from '../components/ui/BlurText';
import { BentoGrid, BentoItem } from '../components/ui/BentoGrid';
import '../styles/global.css';

const StageCard = ({ step, title, icon, description, features, onClick, accent, tint, glow }) => (
    <SpotlightCard
        onClick={onClick}
        padding="26px"
        borderRadius="22px"
        spotlightColor={glow}
        style={{ height: '100%' }}
    >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
            <div style={{
                backgroundColor: tint,
                width: '52px',
                height: '52px',
                borderRadius: '15px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                {React.createElement(icon, { size: 25, color: accent })}
            </div>
            <span style={{
                fontFamily: 'var(--font-display)',
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: accent,
                backgroundColor: tint,
                padding: '5px 11px',
                borderRadius: '9999px'
            }}>
                STAGE {step}
            </span>
        </div>

        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.3rem', fontWeight: 800, color: 'var(--km-ink)' }}>{title}</h3>
        <p style={{ color: 'var(--km-ink-secondary)', marginBottom: '18px', fontSize: '0.94rem', lineHeight: 1.55 }}>
            {description}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', marginBottom: '22px' }}>
            {features.map((feature, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', fontSize: '0.88rem', color: 'var(--km-ink)', fontWeight: 500 }}>
                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: accent, marginRight: '10px', flexShrink: 0 }}></div>
                    {feature}
                </div>
            ))}
        </div>

        <div style={{
            marginTop: 'auto',
            paddingTop: '14px',
            borderTop: '1px solid var(--km-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: accent,
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '0.92rem'
        }}>
            <span>Open Stage</span>
            <ArrowRight size={17} />
        </div>
    </SpotlightCard>
);

const FarmManagement = () => {
    const navigate = useNavigate();

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="km-hero-banner" style={{ padding: '26px 30px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#FDE68A', marginBottom: '8px' }}>
                    Seed to Mandi • बीज से मंडी तक
                </div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0 0 6px 0' }}>
                    <BlurText text="Farm Management Lifecycle" />
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.82)', margin: 0, maxWidth: '640px' }}>
                    Step-by-step tools for planning your season, caring for standing crops, scheduling tasks, and getting the best mandi return.
                </p>
            </div>

            <BentoGrid minColWidth="360px" gap="22px">
                <BentoItem index={0}>
                    <StageCard
                        step="01"
                        title="Planning Stage"
                        icon={Sprout}
                        accent="#2D6A4F"
                        tint="#E8F3EC"
                        glow="rgba(45, 106, 79, 0.1)"
                        description="Choose the most profitable crop for your soil type, farm size, and upcoming season."
                        features={['Crop Selection Recommender', 'Soil & Weather Suitability', 'Government Scheme Hints']}
                        onClick={() => navigate('/farm-management/planning')}
                    />
                </BentoItem>
                <BentoItem index={1}>
                    <StageCard
                        step="02"
                        title="Farming Stage"
                        icon={Tractor}
                        accent="#B45309"
                        tint="#FEF3C7"
                        glow="rgba(217, 119, 6, 0.12)"
                        description="Keep standing crops healthy with AI leaf diagnosis, smart watering, and fertilizer advice."
                        features={['Crop Doctor (Disease Detection)', 'Smart Irrigation', 'Input Optimizer']}
                        onClick={() => navigate('/farm-management/farming')}
                    />
                </BentoItem>
                <BentoItem index={2}>
                    <StageCard
                        step="03"
                        title="Post-Harvest Stage"
                        icon={Warehouse}
                        accent="#9A3412"
                        tint="#FFEDD5"
                        glow="rgba(194, 65, 12, 0.1)"
                        description="Decide where and when to sell for peak profit, and turn crop residue into extra income."
                        features={['Mandi Price Comparison', 'Storage vs Sell Advice', 'Stubble (Parali) Options']}
                        onClick={() => navigate('/farm-management/post-harvest')}
                    />
                </BentoItem>
                <BentoItem index={3}>
                    <StageCard
                        step="04"
                        title="Calendar & Tasks"
                        icon={CalendarClock}
                        accent="#0369A1"
                        tint="#E0F2FE"
                        glow="rgba(3, 105, 161, 0.1)"
                        description="Organize your daily irrigation, spraying, harvesting, and market trips in one timeline."
                        features={['Month / Week / Agenda Views', 'Farm Activity Reminders', 'Crop Event Tracking']}
                        onClick={() => navigate('/farm-management/calendar')}
                    />
                </BentoItem>
            </BentoGrid>
        </div>
    );
};

export default FarmManagement;
