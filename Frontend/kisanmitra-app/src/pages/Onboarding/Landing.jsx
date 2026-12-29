import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Mic, ShieldCheck, Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import BotanicalGlyph from '../../components/krishi/BotanicalGlyph';
import FieldParcelMap from '../../components/krishi/FieldParcelMap';
import ContourDivider from '../../components/krishi/ContourDivider';
import CycleTicks from '../../components/krishi/CycleTicks';

const LANGUAGES = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिं' },
    { code: 'mr', label: 'मर' },
];

const DEMO_PLOTS = [
    { id: 'w1', name: 'Wheat', area_acres: 5, status: 'Vegetative', statusColor: 'green', day: 48, total: 120 },
    { id: 'm1', name: 'Mustard', area_acres: 2.5, status: 'Needs Attention', statusColor: 'yellow', day: 67, total: 110 },
    { id: 'o1', name: 'Onion', area_acres: 1.5, status: 'Germination', statusColor: 'green', day: 19, total: 105 },
];

const SKY_MODES = [
    { id: 'clear', label: 'Clear', temp: 31, rain: 14, verdict: 'Spray OK' },
    { id: 'monsoon', label: 'Monsoon', temp: 24, rain: 82, verdict: 'Hold Spray' },
    { id: 'heatwave', label: 'Heat', temp: 39, rain: 4, verdict: 'Water Early' },
];

const VOICE_EXAMPLES = [
    {
        id: 'spray',
        prompt: '“क्या आज सरसों पर छिड़काव करूँ?”',
        tag: 'Weather + Pest',
        reply: 'Rain chance is low (14%) until afternoon. Best spray window: 07:15–09:30 with neem oil 3 ml/L.',
        gate: 'Advisory only — no record changed',
    },
    {
        id: 'mandi',
        prompt: '“गेहूँ का नज़दीकी मंडी भाव?”',
        tag: 'APMC Compare',
        reply: 'Compare Lasalgaon vs. Niphad net return after transport & storage cost before deciding when to sell.',
        gate: 'Read-only market guidance',
    },
    {
        id: 'ledger',
        prompt: '“₹1,200 यूरिया खर्च लिखो”',
        tag: 'Bahi-Khata Write',
        reply: 'Ready to record Expense: Urea ₹1,200 under Input Costs. Please confirm before saving.',
        gate: 'Two-turn confirm gate before DB write',
    },
];

const COPY = {
    en: {
        brand: 'KisaanMitra',
        navSystem: 'System',
        navVoice: 'Voice',
        navLifecycle: 'Lifecycle',
        openApp: 'Open App',
        eyebrow: 'Voice-first farming companion · EN · हिं · मर',
        heroTitleTop: 'Your farm,',
        heroTitleAccent: 'in your own voice.',
        heroDesc: 'Plan every season, inspect standing crops, compare APMC returns, keep a clear Bahi-Khata ledger, and share equipment across your village.',
        ctaPrimary: 'Get Started',
        ctaSecondary: 'Explore Dashboard',
        previewTitle: 'Interactive field preview',
        pillarsTitle: 'Designed around real fieldwork',
        pillarsSub: 'Built for bright sunlight, bilingual clarity, and calm decision-making — not cluttered spreadsheets.',
        pillars: [
            { num: '01', title: 'Seed to Mandi Lifecycle', desc: 'Move smoothly from crop suitability and leaf checks to net mandi return and residue options.' },
            { num: '02', title: 'Voice-First in 3 Languages', desc: 'Speak naturally in Hindi, Marathi, or English with explicit confirmation before any write hits your ledger.' },
            { num: '03', title: 'Living Bahi-Khata Ledger', desc: 'Track every rupee of input cost and harvest revenue with tabular clarity instead of buried rows.' },
            { num: '04', title: 'Village Rentals & Land Pools', desc: 'Share tractors and form collective selling pools with nearby farmers directly inside the app.' },
        ],
        voiceTitle: 'Ask naturally. Confirm before writing.',
        voiceSub: 'Every voice command that touches your farm database pauses for a clear yes/no confirmation.',
        lifecycleTitle: 'Three season stages. One clear workspace.',
        stages: [
            { num: '01', name: 'Planning', crop: 'wheat', stage: 'germination', tone: 'ok', desc: 'Soil-matched crop advice, season fit, and subsidy hints before you sow.' },
            { num: '02', name: 'Farming', crop: 'mustard', stage: 'flowering', tone: 'warn', desc: 'Crop Doctor leaf scans, irrigation timing, and stage-specific treatment advice.' },
            { num: '03', name: 'Post-Harvest', crop: 'onion', stage: 'harvest', tone: 'ok', desc: 'APMC mandi comparisons factoring transport, storage, and stubble reuse.' },
        ],
        finalTitle: 'Bring calm clarity back to every acre.',
        finalSub: 'Sign in with OTP or continue as guest to explore the full KisaanMitra workspace.',
        finalCta: 'Launch KisaanMitra',
        footer: '© 2026 KisaanMitra · Built for Indian farmers',
    },
    hi: {
        brand: 'किसानमित्र',
        navSystem: 'प्रणाली',
        navVoice: 'आवाज़',
        navLifecycle: 'फसल चक्र',
        openApp: 'ऐप खोलें',
        eyebrow: 'आवाज़-आधारित कृषि साथी · EN · हिं · मर',
        heroTitleTop: 'आपका खेत,',
        heroTitleAccent: 'आपकी अपनी भाषा में।',
        heroDesc: 'हर मौसम की योजना बनाएं, खड़ी फसल की जांच करें, मंडी भाव की तुलना करें, साफ़ बही-खाता रखें और गाँव में उपकरण साझा करें।',
        ctaPrimary: 'शुरू करें',
        ctaSecondary: 'डैशबोर्ड देखें',
        previewTitle: 'इंटरैक्टिव खेत झलक',
        pillarsTitle: 'असली खेती के हिसाब से डिज़ाइन किया गया',
        pillarsSub: 'तेज़ धूप में साफ़ पठनीयता, सरल भाषा और शांत निर्णय लेने के लिए बनाया गया।',
        pillars: [
            { num: '01', title: 'बीज से मंडी तक', desc: 'फसल चयन और पत्ती जांच से लेकर शुद्ध मंडी लाभ और पराली प्रबंधन तक एक साथ।' },
            { num: '02', title: 'तीन भाषाओं में बोलें', desc: 'हिंदी, मराठी या अंग्रेज़ी में बोलें — रिकॉर्ड बदलने से पहले हमेशा साफ़ पुष्टि।' },
            { num: '03', title: 'स्पष्ट बही-खाता', desc: 'लागत और आय के हर रुपये को साफ़-सुथरे लेजर में तुरंत ट्रैक करें।' },
            { num: '04', title: 'साझा खेती व उपकरण', desc: 'आसपास के किसानों के साथ ट्रैक्टर किराए और सामूहिक बिक्री समूह बनाएं।' },
        ],
        voiceTitle: 'स्वाभाविक रूप से पूछें। लिखने से पहले पुष्टि करें।',
        voiceSub: 'डेटाबेस में कोई भी जानकारी सहेजने से पहले किसानमित्र आपसे पुष्टि लेता है।',
        lifecycleTitle: 'तीन चरण। एक साफ़ कार्यक्षेत्र।',
        stages: [
            { num: '01', name: 'योजना', crop: 'wheat', stage: 'germination', tone: 'ok', desc: 'बुआई से पहले मिट्टी के अनुसार फसल सुझाव और सरकारी योजना जानकारी।' },
            { num: '02', name: 'खेती', crop: 'mustard', stage: 'flowering', tone: 'warn', desc: 'पत्ती रोग पहचान, सिंचाई समय और चरण के अनुसार उपचार सलाह।' },
            { num: '03', name: 'कटाई के बाद', crop: 'onion', stage: 'harvest', tone: 'ok', desc: 'परिवहन और भंडारण लागत के साथ मंडी लाभ तुलना।' },
        ],
        finalTitle: 'हर एकड़ के लिए स्पष्ट और भरोसेमंद साथी।',
        finalSub: 'ओटीपी से लॉगिन करें या तुरंत किसानमित्र कार्यक्षेत्र देखें।',
        finalCta: 'किसानमित्र शुरू करें',
        footer: '© 2026 किसानमित्र · भारतीय किसानों के लिए निर्मित',
    },
    mr: {
        brand: 'किसानमित्र',
        navSystem: 'प्रणाली',
        navVoice: 'आवाज',
        navLifecycle: 'पीक चक्र',
        openApp: 'ॲप उघडा',
        eyebrow: 'आवाजावर आधारित शेती साथी · EN · हिं · मर',
        heroTitleTop: 'तुमचे शेत,',
        heroTitleAccent: 'तुमच्या स्वतःच्या भाषेत.',
        heroDesc: 'प्रत्येक हंगामाचे नियोजन करा, उभी पिके तपासा, बाजार भावांची तुलना करा, स्पष्ट वही-खाते ठेवा आणि गावात अवजारे शेअर करा.',
        ctaPrimary: 'सुरू करा',
        ctaSecondary: 'डॅशबोर्ड पहा',
        previewTitle: 'इंटरॅक्टिव्ह शेत झलक',
        pillarsTitle: 'खऱ्या शेतीच्या गरजेनुसार तयार केलेले',
        pillarsSub: 'कडक उन्हात स्पष्ट दिसणारे, सोप्या भाषेतील आणि शांत निर्णयांसाठी डिझाइन केलेले.',
        pillars: [
            { num: '01', title: 'बियापासून बाजारापर्यंत', desc: 'पीक निवड, पान तपासणी ते निव्वळ बाजार नफ्यापर्यंत एकाच ठिकाणी.' },
            { num: '02', title: 'तीन भाषांमध्ये बोला', desc: 'हिंदी, मराठी किंवा इंग्रजीत बोला — कोणतीही नोंद जतन करण्यापूर्वी स्पष्ट पुष्टी.' },
            { num: '03', title: 'स्पष्ट वही-खाते', desc: 'प्रत्येक खर्च आणि उत्पन्नाचा हिशोब स्वच्छ तक्त्यात ठेवा.' },
            { num: '04', title: 'साझा शेती आणि अवजारे', desc: 'जवळच्या शेतकऱ्यांसोबत ट्रॅक्टर भाडे आणि सामूहिक विक्री गट तयार करा.' },
        ],
        voiceTitle: 'सहज विचारा. जतन करण्यापूर्वी पुष्टी करा.',
        voiceSub: 'डेटाबेसमध्ये बदल करण्यापूर्वी किसानमित्र तुमची स्पष्ट परवानगी घेतो.',
        lifecycleTitle: 'तीन टप्पे. एक स्पष्ट कार्यक्षेत्र.',
        stages: [
            { num: '01', name: 'नियोजन', crop: 'wheat', stage: 'germination', tone: 'ok', desc: 'पेरणीपूर्वी मातीनुसार योग्य पीक सल्ला आणि योजनांची माहिती.' },
            { num: '02', name: 'शेती', crop: 'mustard', stage: 'flowering', tone: 'warn', desc: 'पान रोग तपासणी, सिंचन वेळ आणि अवस्था-आधारित उपचार सल्ला.' },
            { num: '03', name: 'काढणीनंतर', crop: 'onion', stage: 'harvest', tone: 'ok', desc: 'वाहतूक व साठवण खर्च धरून एपीएमसी बाजार तुलना.' },
        ],
        finalTitle: 'प्रत्येक एकरासाठी स्पष्ट आणि विश्वासार्ह साथी.',
        finalSub: 'ओटीपीने लॉगिन करा किंवा थेट किसानमित्र कार्यक्षेत्र पहा.',
        finalCta: 'किसानमित्र सुरू करा',
        footer: '© 2026 किसानमित्र · भारतीय शेतकऱ्यांसाठी निर्मित',
    },
};

const Landing = () => {
    const navigate = useNavigate();
    const { language, changeLanguage } = useLanguage();
    const copy = COPY[language] || COPY.en;
    const [skyMode, setSkyMode] = useState('clear');
    const [selectedPlotId, setSelectedPlotId] = useState('m1');
    const [voiceIdx, setVoiceIdx] = useState(2);

    const activeSky = SKY_MODES.find((m) => m.id === skyMode) || SKY_MODES[0];
    const activePlot = DEMO_PLOTS.find((p) => p.id === selectedPlotId) || DEMO_PLOTS[0];
    const activeVoice = VOICE_EXAMPLES[voiceIdx];

    return (
        <div className={`km-shell km-shell--${skyMode}`} style={{ minHeight: '100vh' }}>
            {/* Whisper-quiet top bar */}
            <header style={{
                position: 'sticky',
                top: 0,
                zIndex: 60,
                backdropFilter: 'blur(12px)',
                background: 'rgba(240, 234, 221, 0.58)',
                borderBottom: '1px solid rgba(27, 21, 16, 0.12)',
            }}>
                <div style={{
                    maxWidth: '1180px',
                    margin: '0 auto',
                    padding: '13px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className="km-rail-mark">K</span>
                        <span style={{ fontSize: '1.05rem', fontWeight: 800, letterSpacing: '-0.025em' }}>
                            {copy.brand}
                        </span>
                    </div>

                    <nav style={{ display: 'flex', alignItems: 'center', gap: '24px' }} className="hidden md:flex">
                        <a href="#system" style={{ fontSize: '0.86rem', fontWeight: 600, color: 'rgba(27,21,16,0.74)' }}>{copy.navSystem}</a>
                        <a href="#voice" style={{ fontSize: '0.86rem', fontWeight: 600, color: 'rgba(27,21,16,0.74)' }}>{copy.navVoice}</a>
                        <a href="#lifecycle" style={{ fontSize: '0.86rem', fontWeight: 600, color: 'rgba(27,21,16,0.74)' }}>{copy.navLifecycle}</a>
                    </nav>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="km-lang-switch" role="group" aria-label="Language switcher">
                            {LANGUAGES.map((item) => (
                                <button
                                    key={item.code}
                                    type="button"
                                    onClick={() => changeLanguage(item.code)}
                                    className={`km-lang-btn ${language === item.code ? 'active' : ''}`}
                                >
                                    {language === item.code && (
                                        <motion.span
                                            layoutId="landingLangPill"
                                            className="km-lang-pill"
                                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                        />
                                    )}
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="km-btn-brass hidden sm:inline-flex"
                            style={{ padding: '8px 16px', fontSize: '0.8rem' }}
                            onClick={() => navigate('/login')}
                        >
                            {copy.openApp} <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            </header>

            {/* Hero Stage — Open Daylight Sky + Live Interactive Field Preview */}
            <section style={{ position: 'relative', zIndex: 2, padding: 'clamp(44px, 7vw, 88px) 24px 48px' }}>
                <div style={{
                    maxWidth: '1180px',
                    margin: '0 auto',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: 'clamp(28px, 5vw, 56px)',
                    alignItems: 'center',
                }}>
                    <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            color: 'var(--km-leaf-800)',
                            marginBottom: '18px',
                        }}>
                            <span className="km-live-dot" />
                            <span>{copy.eyebrow}</span>
                        </div>

                        <h1 style={{
                            fontSize: 'clamp(2.65rem, 6vw, 4.75rem)',
                            fontWeight: 800,
                            lineHeight: 0.96,
                            letterSpacing: '-0.04em',
                            margin: '0 0 22px 0',
                            color: 'var(--km-ink)',
                        }}>
                            {copy.heroTitleTop}<br />
                            <span style={{ color: 'var(--km-leaf-700)' }}>{copy.heroTitleAccent}</span>
                        </h1>

                        <p style={{
                            fontSize: 'clamp(1rem, 1.6vw, 1.18rem)',
                            lineHeight: 1.55,
                            color: 'var(--km-ink-secondary)',
                            maxWidth: '520px',
                            margin: '0 0 30px 0',
                        }}>
                            {copy.heroDesc}
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                            <button
                                type="button"
                                className="km-btn-primary"
                                style={{ padding: '13px 26px', fontSize: '0.96rem' }}
                                onClick={() => navigate('/login')}
                            >
                                {copy.ctaPrimary} <ArrowRight size={17} />
                            </button>
                            <button
                                type="button"
                                className="km-btn-secondary"
                                style={{ padding: '13px 24px', fontSize: '0.96rem' }}
                                onClick={() => navigate('/dashboard')}
                            >
                                {copy.ctaSecondary}
                            </button>
                        </div>
                    </motion.div>

                    {/* Live Interactive Field Instrument Specimen */}
                    <motion.div
                        initial={{ opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                            borderRadius: '26px',
                            padding: '22px',
                            background: 'rgba(252, 248, 240, 0.58)',
                            backdropFilter: 'blur(16px)',
                            border: '1px solid rgba(27, 21, 16, 0.14)',
                            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 28px 60px rgba(27, 21, 16, 0.14)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '18px',
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'rgba(27,21,16,0.72)' }}>
                                {copy.previewTitle}
                            </span>
                            <div style={{ display: 'inline-flex', gap: '4px', padding: '3px', borderRadius: '999px', background: 'rgba(27,21,16,0.08)' }}>
                                {SKY_MODES.map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setSkyMode(m.id)}
                                        style={{
                                            padding: '4px 10px',
                                            borderRadius: '999px',
                                            border: 'none',
                                            background: skyMode === m.id ? '#1b1510' : 'transparent',
                                            color: skyMode === m.id ? '#f5b726' : 'rgba(27,21,16,0.72)',
                                            fontSize: '0.72rem',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                                <span className="km-num" style={{ fontSize: '2.8rem', fontWeight: 700, lineHeight: 0.9, letterSpacing: '-0.05em' }}>
                                    {activeSky.temp}°
                                </span>
                                <span style={{ fontSize: '0.82rem', color: 'var(--km-ink-secondary)' }}>
                                    <span className="km-num" style={{ fontSize: '0.74rem' }}>{activeSky.rain}%</span> rain
                                </span>
                            </div>
                            <span style={{
                                padding: '4px 11px',
                                borderRadius: '999px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                background: skyMode === 'monsoon' ? 'rgba(200,67,27,0.16)' : skyMode === 'heatwave' ? 'rgba(217,145,0,0.22)' : 'rgba(47,111,62,0.16)',
                                color: skyMode === 'monsoon' ? '#a63210' : skyMode === 'heatwave' ? '#7c4d00' : '#1f4f2b',
                            }}>
                                ● {activeSky.verdict}
                            </span>
                        </div>

                        <FieldParcelMap
                            crops={DEMO_PLOTS}
                            selectedId={selectedPlotId}
                            onSelect={setSelectedPlotId}
                            label="Sample farm layout"
                            hint="Click a plot"
                            healthyLabel="Healthy"
                            watchLabel="Pest watch"
                        />

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '44px minmax(0, 1fr) auto',
                            gap: '12px',
                            alignItems: 'center',
                            paddingTop: '14px',
                            borderTop: '1px solid rgba(27,21,16,0.14)',
                        }}>
                            <BotanicalGlyph
                                name={activePlot.name}
                                stage={activePlot.status}
                                status={activePlot.statusColor === 'yellow' ? 'warn' : 'ok'}
                                size={44}
                            />
                            <div>
                                <div style={{ fontSize: '0.96rem', fontWeight: 800 }}>
                                    {activePlot.name} <span style={{ fontWeight: 500, fontSize: '0.78rem', color: 'var(--km-ink-muted)' }}>{activePlot.area_acres} ac</span>
                                </div>
                                <div style={{ marginTop: '6px' }}>
                                    <CycleTicks
                                        value={activePlot.day}
                                        max={activePlot.total}
                                        tone={activePlot.statusColor === 'yellow' ? 'warn' : 'ok'}
                                        ticks={20}
                                    />
                                </div>
                            </div>
                            <div className="km-num" style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                                {activePlot.day}<span style={{ fontSize: '0.68rem', opacity: 0.45 }}>/{activePlot.total}</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* 3-Layer Topographic Contour Ridge -> Black-Loam Editorial Pillars */}
            <ContourDivider />

            <section id="system" className="km-loam-plate" style={{ padding: '56px 24px 68px' }}>
                <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
                    <div style={{ maxWidth: '620px', marginBottom: '36px' }}>
                        <h2 style={{ fontSize: 'clamp(1.8rem, 3.6vw, 2.75rem)', fontWeight: 800, lineHeight: 1.05, margin: '0 0 10px 0' }}>
                            {copy.pillarsTitle}
                        </h2>
                        <p style={{ margin: 0, fontSize: '1rem', color: 'rgba(243,236,224,0.72)', lineHeight: 1.55 }}>
                            {copy.pillarsSub}
                        </p>
                    </div>

                    <div style={{ borderTop: '1px solid rgba(243,236,224,0.16)' }}>
                        {copy.pillars.map((item) => (
                            <div
                                key={item.num}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '48px minmax(0, 1fr)',
                                    gap: '18px',
                                    alignItems: 'baseline',
                                    padding: '22px 0',
                                    borderBottom: '1px solid rgba(243,236,224,0.14)',
                                }}
                            >
                                <span className="km-num" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f5b726' }}>
                                    {item.num}
                                </span>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                                    gap: '10px 28px',
                                    alignItems: 'baseline',
                                }}>
                                    <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>{item.title}</h3>
                                    <p style={{ margin: 0, fontSize: '0.94rem', color: 'rgba(243,236,224,0.74)', lineHeight: 1.55 }}>{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Interactive Voice Safety Section */}
            <section id="voice" style={{ position: 'relative', zIndex: 2, padding: '68px 24px', background: 'linear-gradient(180deg, #eae1ce 0%, #f3ece0 100%)' }}>
                <div style={{
                    maxWidth: '1180px',
                    margin: '0 auto',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '36px',
                    alignItems: 'center',
                }}>
                    <div>
                        <h2 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 800, lineHeight: 1.06, margin: '0 0 12px 0' }}>
                            {copy.voiceTitle}
                        </h2>
                        <p style={{ fontSize: '1rem', color: 'var(--km-ink-secondary)', margin: '0 0 24px 0', maxWidth: '480px', lineHeight: 1.55 }}>
                            {copy.voiceSub}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {VOICE_EXAMPLES.map((ex, i) => (
                                <button
                                    key={ex.id}
                                    type="button"
                                    onClick={() => setVoiceIdx(i)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '12px',
                                        padding: '14px 16px',
                                        borderRadius: '14px',
                                        border: voiceIdx === i ? '1.5px solid #1b1510' : '1px solid rgba(27,21,16,0.14)',
                                        background: voiceIdx === i ? '#1b1510' : 'rgba(255,252,245,0.68)',
                                        color: voiceIdx === i ? '#f7f1e6' : '#1b1510',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        transition: 'all 0.16s ease',
                                    }}
                                >
                                    <span style={{ fontSize: '0.96rem', fontWeight: 700 }}>{ex.prompt}</span>
                                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: voiceIdx === i ? '#f5b726' : 'rgba(27,21,16,0.58)', whiteSpace: 'nowrap' }}>
                                        {ex.tag}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{
                        borderRadius: '24px',
                        padding: '28px',
                        background: 'linear-gradient(180deg, #251c14 0%, #17110c 100%)',
                        color: '#f3ece0',
                        boxShadow: 'inset 0 1px 0 rgba(255,230,185,0.14), 0 24px 50px rgba(27,21,16,0.22)',
                        minHeight: '220px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '20px',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '999px',
                                background: '#e59c0b',
                                color: '#1b1510',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                                <Mic size={16} />
                            </span>
                            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f5b726' }}>
                                {activeVoice.tag}
                            </span>
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeVoice.id}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.2 }}
                                style={{ fontSize: '1.08rem', lineHeight: 1.5, fontWeight: 500, color: '#f7f1e6' }}
                            >
                                {activeVoice.reply}
                            </motion.div>
                        </AnimatePresence>

                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            paddingTop: '14px',
                            borderTop: '1px solid rgba(243,236,224,0.14)',
                            fontSize: '0.78rem',
                            color: '#8ce063',
                            fontWeight: 600,
                        }}>
                            {activeVoice.id === 'ledger' ? <ShieldCheck size={15} /> : <Check size={15} />}
                            <span>{activeVoice.gate}</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Lifecycle Stages Trio */}
            <section id="lifecycle" style={{ position: 'relative', zIndex: 2, padding: '64px 24px 72px', background: '#f3ece0', borderTop: '1px solid rgba(27,21,16,0.1)' }}>
                <div style={{ maxWidth: '1180px', margin: '0 auto' }}>
                    <h2 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 800, margin: '0 0 32px 0' }}>
                        {copy.lifecycleTitle}
                    </h2>
                    <div className="km-strip-list">
                        {copy.stages.map((st, idx) => (
                            <div
                                key={st.num}
                                className="km-strip-row"
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '52px minmax(0, 1fr)',
                                    gap: '18px',
                                    alignItems: 'center',
                                    padding: '22px 4px',
                                }}
                            >
                                <BotanicalGlyph name={st.crop} stage={st.stage} status={st.tone} index={idx} size={48} />
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                                        <span className="km-num" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--km-brass-700)' }}>{st.num}</span>
                                        <h3 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 800 }}>{st.name}</h3>
                                    </div>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)', maxWidth: '620px' }}>{st.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Closing Loam Finale */}
            <ContourDivider />
            <footer className="km-loam-plate" style={{ padding: '68px 24px 44px' }}>
                <div style={{ maxWidth: '820px', margin: '0 auto', textAlign: 'center' }}>
                    <h2 style={{ fontSize: 'clamp(2rem, 4.5vw, 3.4rem)', fontWeight: 800, lineHeight: 1.03, margin: '0 0 14px 0', color: '#f7f1e6' }}>
                        {copy.finalTitle}
                    </h2>
                    <p style={{ margin: '0 auto 28px', maxWidth: '520px', fontSize: '1rem', color: 'rgba(243,236,224,0.72)' }}>
                        {copy.finalSub}
                    </p>
                    <button
                        type="button"
                        className="km-btn-brass"
                        style={{ padding: '14px 30px', fontSize: '0.98rem' }}
                        onClick={() => navigate('/login')}
                    >
                        {copy.finalCta} <ArrowRight size={17} />
                    </button>
                    <div style={{ marginTop: '48px', fontSize: '0.78rem', color: 'rgba(243,236,224,0.48)' }}>
                        {copy.footer}
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Landing;
