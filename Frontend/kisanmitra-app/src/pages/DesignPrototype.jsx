import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import './DesignPrototype.css';

/* --------------------------------------------------------------------------
   Custom Hand-Crafted SVG Icon Families (ZERO lucide-react / pastel boxes)
   -------------------------------------------------------------------------- */

// Compact single-weight geometric glyphs for Krishi OS floating dock (no Lucide!)
const DockGlyph = ({ kind }) => {
    switch (kind) {
        case 'home':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="11" y="2.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                    <rect x="2.5" y="11" width="15" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
                </svg>
            );
        case 'field':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <line x1="2.5" y1="16.5" x2="17.5" y2="16.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <line x1="10" y1="16.5" x2="10" y2="5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <path d="M10 11 C6 10.5 4.8 7.5 5.5 5.5 C7.8 6 9.3 8 10 11Z" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M10 9 C14 8.5 15.2 5.5 14.5 3.5 C12.2 4 10.7 6 10 9Z" stroke="currentColor" strokeWidth="1.5" />
                </svg>
            );
        case 'doctor':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M3 6.5V4.5A1.5 1.5 0 0 1 4.5 3h2M13.5 3h2A1.5 1.5 0 0 1 17 4.5v2M17 13.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M6.5 17h-2A1.5 1.5 0 0 1 3 15.5v-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.7" />
                </svg>
            );
        case 'mandi':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M3 14.5L7.5 9.5L11 12L16.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M13 5.5h3.5V9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            );
        case 'khata':
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <rect x="4" y="2.8" width="12" height="14.4" rx="1.8" stroke="currentColor" strokeWidth="1.7" />
                    <line x1="7" y1="7" x2="13" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="7" y1="10.5" x2="13" y2="10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <line x1="7" y1="14" x2="10.5" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );
        default:
            return (
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="7" cy="7.5" r="2.6" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="13.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M3 16c.5-2.6 2-4 4-4s3.5 1.4 4 4M11.5 16c.3-1.8 1.3-2.8 2.8-2.8 1.3 0 2.3.9 2.7 2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
            );
    }
};

const KOS_NAV_ITEMS = [
    { id: 'home', en: 'Home', hi: 'होम' },
    { id: 'field', en: 'Fields', hi: 'खेत' },
    { id: 'doctor', en: 'Crop Doctor', hi: 'पत्ती जांच' },
    { id: 'mandi', en: 'Mandi', hi: 'मंडी भाव' },
    { id: 'khata', en: 'Bahi-Khata', hi: 'खाता' },
    { id: 'pool', en: 'Village Pool', hi: 'साझा खेती' },
];

// Family A: Refined botanical cross-section SVG (tapered soil seam + organic breeze sway)
const GrowthStageGlyph = ({ stage = 'vegetative', statusColor = 'green', name = '', index = 0 }) => {
    const isWarn = statusColor === 'yellow' || statusColor === 'orange';
    const stem = isWarn ? '#b83c17' : '#263827';
    const isOnion = /onion|प्याज|कांदा/i.test(name);
    const isFlower = /flower|fruit|ripen|harvest|mustard|सरसों|मोहरी/i.test(stage + ' ' + name);
    return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" aria-hidden="true">
            {/* Soft tapered earth bed */}
            <path d="M5 34 Q23 31 41 34 L39 40 Q23 42 7 40 Z" fill="rgba(37,28,20,0.14)" />
            <path d="M5 34 Q23 31 41 34" stroke="#251c14" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M23 33.5 C21 37 20 39 18 41 M23 33.5 L23 41 M23 33.5 C25 37 26 39 28 41" stroke="#5a4532" strokeWidth="1" opacity="0.7" strokeLinecap="round" />
            <g className="kos-sway" style={{ animationDelay: `${index * -1.4}s` }}>
                {isOnion ? (
                    <>
                        <path d="M23 21 C18 22 15.5 27 17.5 32.5 C20 34 26 34 28.5 32.5 C30.5 27 28 22 23 21Z" fill="#a24352" stroke="#251c14" strokeWidth="1.2" />
                        <path d="M23 22 C21.5 26 21.5 30 22.5 33 M23 22 C24.5 26 24.5 30 23.5 33" stroke="rgba(255,235,238,0.45)" strokeWidth="0.9" />
                        <path d="M21 21 C19 15 17 10 15.5 6.5 M23 21 C23 14 23 9 23 5 M25 21 C27 15 29 10 30.5 6.5" stroke="#2f6f3e" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                ) : isFlower ? (
                    <>
                        <path d="M23 33 C22.5 25 23.5 16 24 8" stroke={stem} strokeWidth="2" strokeLinecap="round" />
                        <path d="M23 26 C15 24 12 19 13.5 15 C18 16.5 21.5 20.5 23 26Z" fill="rgba(47,111,62,0.34)" stroke={stem} strokeWidth="1.2" />
                        <path d="M23.2 22 C30.5 20 33.5 15 32 11.5 C27.5 13 24.5 16.5 23.2 22Z" fill="rgba(47,111,62,0.34)" stroke={stem} strokeWidth="1.2" />
                        <circle cx="24" cy="7.5" r="3.2" fill="#e59c0b" stroke={stem} strokeWidth="1.1" />
                        <circle cx="18" cy="10.5" r="2.1" fill="#f5b726" stroke={stem} strokeWidth="0.9" />
                        <circle cx="29.5" cy="10.5" r="2.1" fill="#f5b726" stroke={stem} strokeWidth="0.9" />
                        <circle cx="21" cy="14" r="1.4" fill="#e59c0b" />
                    </>
                ) : (
                    <>
                        {/* Gently arched wheat stalk */}
                        <path d="M23 33 C22.5 24 23.5 14 26 6" stroke={stem} strokeWidth="2" strokeLinecap="round" />
                        <path d="M22.8 26 C15 24.5 11.5 19 12.5 15.5 C17 17.5 20.5 21 22.8 26Z" fill="rgba(47,111,62,0.3)" stroke={stem} strokeWidth="1.2" />
                        <path d="M24.2 14 C19.5 12 17.5 9.5 18 7.5 M24.6 10.5 C20.5 9 19 6.5 19.8 4.8 M24 17.5 C19.5 15.8 17 13 17.6 11" stroke="#d48c00" strokeWidth="1.9" strokeLinecap="round" />
                        <path d="M24.8 14 C29 12.8 31.5 10.5 31.5 8.5 M25.2 10.5 C29 9.5 31 7.2 31.2 5.4 M24.4 17.5 C29 16.5 31.8 14 31.8 12" stroke="#e59c0b" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                )}
            </g>
        </svg>
    );
};

// Family B: Warli / Woodblock Ink Stamps for Bahi-Khata Almanac
const WoodblockStamp = ({ kind = 'wheat' }) => {
    const color = kind === 'pest' || kind === 'alert' ? '#c23523' : '#102242';
    if (kind === 'rain') {
        return (
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M7 14 C7 10 10 8 13.5 8 C16.5 8 18.5 9.5 19.5 11.5 C21.5 11.5 23 13 23 15 C23 16.5 21.8 18 20 18 H8 C6.5 18 5 16.8 5 15.2 C5 14 5.9 13.2 7 13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
                <line x1="9" y1="21" x2="7.5" y2="25" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
                <line x1="14.5" y1="21" x2="13" y2="25" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
                <line x1="20" y1="21" x2="18.5" y2="25" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
            </svg>
        );
    }
    if (kind === 'pest' || kind === 'alert') {
        return (
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <polygon points="14,3 25,24 3,24" stroke={color} strokeWidth="1.8" strokeLinejoin="miter" />
                <line x1="14" y1="10" x2="14" y2="17" stroke={color} strokeWidth="2" />
                <rect x="13" y="19.5" width="2" height="2" fill={color} />
            </svg>
        );
    }
    if (kind === 'mustard') {
        return (
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <line x1="16" y1="28" x2="16" y2="11" stroke={color} strokeWidth="1.8" />
                <circle cx="16" cy="9" r="3" stroke="#c98b06" strokeWidth="1.8" fill="#c98b06" />
                <circle cx="10" cy="14" r="2.2" stroke={color} strokeWidth="1.5" />
                <circle cx="22" cy="14" r="2.2" stroke={color} strokeWidth="1.5" />
                <path d="M16 22 L10 25 M16 22 L22 25" stroke={color} strokeWidth="1.6" />
            </svg>
        );
    }
    // Geometric wheat sheaf stamp
    return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <line x1="16" y1="29" x2="16" y2="4" stroke={color} strokeWidth="1.8" />
            <path d="M16 9 L10 6 M16 9 L22 6 M16 14 L9 11 M16 14 L23 11 M16 19 L10 16 M16 19 L22 16" stroke={color} strokeWidth="1.8" />
            <line x1="9" y1="29" x2="23" y2="29" stroke={color} strokeWidth="1.8" />
        </svg>
    );
};

/* --------------------------------------------------------------------------
   Honest Fallback Data (used only when backend feed returns empty/offline)
   -------------------------------------------------------------------------- */
const KOS_COPY = {
    en: {
        soilTag: (ac) => `${ac} AC · BLACK LOAM · RABI`,
        live: 'LIVE',
        sample: 'SAMPLE',
        greet: 'Namaste Ramesh · Rabi Cycle · Day 48',
        headline: 'Your 9 acres, right now.',
        fieldMap: 'Field Map',
        tapPlot: 'Tap a plot',
        acUnit: 'AC',
        moist: 'Moist',
        healthy: 'Healthy',
        pestWatch: 'Pest watch',
        needsAttention: 'Needs Attention',
        rainWord: 'RAIN',
        windSoil: 'WIND 11 KM/H · SOIL 22°C',
        precip: '12H PRECIP',
        window: '07:15–09:30 WINDOW',
        conditions: { clear: 'Clear Daylight', monsoon: 'Monsoon Squall', heatwave: 'Dry Heatwave' },
        verdicts: { clear: 'Spray OK', monsoon: 'Hold Spray', heatwave: 'Water Early' },
        keys: [
            { id: 'doctor', top: 'Crop Doctor', sub: 'Scan leaf', arrow: '↗', primary: true },
            { id: 'field', top: 'Water Plan', sub: 'Irrigation', arrow: '↗' },
            { id: 'khata', top: 'Log Expense', sub: 'Bahi-Khata', arrow: '+' },
            { id: 'pool', top: 'APMC Rates', sub: 'Mandi board', arrow: '↗' },
        ],
        standingCrops: 'Standing Crops',
        dayCycle: 'Day / Cycle',
        harvestIn: (d) => `Harvest in ${d}d`,
        scanLeaf: 'Scan Leaf →',
        bahiCash: 'Bahi-Khata Cash',
        inWord: 'IN',
        outWord: 'OUT',
        mandiRates: 'APMC Mandi Rates',
        urgent: 'URGENT',
        watch: 'WATCH',
        brandSub: 'Farmer Companion',
        askTitle: 'Ask KisanMitra',
        askSub: 'Tap to speak',
        listeningTitle: 'Listening…',
        listeningToast: '● Listening… “How do I treat aphids on mustard?”',
        askShort: 'ASK',
        liveShort: 'LIVE',
        dock: { home: 'OS', field: 'Field', khata: 'Khata', pool: 'Pool' },
        nav: [
            { id: 'home', main: 'Home', sub: 'Overview' },
            { id: 'field', main: 'Fields', sub: 'Active crops' },
            { id: 'doctor', main: 'Crop Doctor', sub: 'Leaf scan' },
            { id: 'mandi', main: 'Mandi', sub: 'APMC rates' },
            { id: 'khata', main: 'Bahi-Khata', sub: 'Cash ledger' },
            { id: 'pool', main: 'Village Pool', sub: 'Shared gear' },
        ],
        stages: { vegetative: 'Vegetative', flowering: 'Flowering', germination: 'Germination', monitoring: 'Monitoring' },
        crops: {
            c1: { name: 'Wheat (HD-2967)', short: 'Wheat', next: 'Crown root irrigation due 06:00 tomorrow.' },
            c2: { name: 'Mustard (Pusa)', short: 'Mustard', next: 'Inspect yellow undersides for aphid colonies.' },
            c3: { name: 'Red Onion', short: 'Onion', next: 'Light evening sprinkler cycle — avoid pooling.' },
        },
        mandiCrops: { WHEAT: 'WHEAT', MUSTARD: 'MUSTARD', ONION: 'ONION', SOYBEAN: 'SOYBEAN' },
        alerts: [
            { title: 'Aphid pressure rising in Flowering Mustard', desc: 'Humidity + 24°C window favors colony spread. Neem oil 3ml/L advisory.' },
            { title: 'Passing western disturbance in 36 hrs', desc: 'Hold urea top-dressing on Plot B until morning wind settles.' },
        ],
        ledgerItems: ['Urea 45kg × 4 bags', 'Wheat seed advance sale', 'Diesel — tube well pump', 'PM-KISAN installment'],
    },
    hi: {
        soilTag: (ac) => `${ac} एकड़ · काली मिट्टी · रबी`,
        live: 'लाइव',
        sample: 'नमूना',
        greet: 'नमस्ते रमेश · रबी चक्र · दिन ४८',
        headline: 'आपके ९ एकड़, अभी की स्थिति।',
        fieldMap: 'खेत का नक्शा',
        tapPlot: 'प्लॉट चुनें',
        acUnit: 'एकड़',
        moist: 'नमी',
        healthy: 'स्वस्थ',
        pestWatch: 'कीट सतर्कता',
        needsAttention: 'ध्यान चाहिए',
        rainWord: 'बारिश',
        windSoil: 'हवा ११ किमी/घं · मिट्टी २२°C',
        precip: '१२ घंटे बारिश',
        window: '०७:१५–०९:३० समय',
        conditions: { clear: 'साफ़ धूप', monsoon: 'मानसून बौछार', heatwave: 'तेज़ लू / गर्मी' },
        verdicts: { clear: 'छिड़काव ठीक', monsoon: 'छिड़काव रोकें', heatwave: 'सुबह पानी दें' },
        keys: [
            { id: 'doctor', top: 'पत्ती जांच', sub: 'क्रॉप डॉक्टर', arrow: '↗', primary: true },
            { id: 'field', top: 'सिंचाई योजना', sub: 'पानी समय', arrow: '↗' },
            { id: 'khata', top: 'खर्च लिखें', sub: 'बही-खाता', arrow: '+' },
            { id: 'pool', top: 'मंडी भाव', sub: 'एपीएमसी दरें', arrow: '↗' },
        ],
        standingCrops: 'खड़ी फसलें',
        dayCycle: 'दिन / चक्र',
        harvestIn: (d) => `कटाई ${d} दिन में`,
        scanLeaf: 'पत्ती स्कैन →',
        bahiCash: 'बही-खाता नकद',
        inWord: 'आय',
        outWord: 'खर्च',
        mandiRates: 'एपीएमसी मंडी भाव',
        urgent: 'जरूरी',
        watch: 'सतर्क',
        brandSub: 'किसान का साथी',
        askTitle: 'किसानमित्र से पूछें',
        askSub: 'बोलकर पूछें',
        listeningTitle: 'सुन रहा हूँ…',
        listeningToast: '● सुन रहा हूँ… “सरसों में माहू का इलाज बताओ”',
        askShort: 'पूछें',
        liveShort: 'लाइव',
        dock: { home: 'होम', field: 'खेत', khata: 'खाता', pool: 'साझा' },
        nav: [
            { id: 'home', main: 'होम', sub: 'खेत सारांश' },
            { id: 'field', main: 'खेत', sub: 'खड़ी फसलें' },
            { id: 'doctor', main: 'पत्ती जांच', sub: 'रोग पहचान' },
            { id: 'mandi', main: 'मंडी भाव', sub: 'ताज़ा दरें' },
            { id: 'khata', main: 'बही-खाता', sub: 'आय और खर्च' },
            { id: 'pool', main: 'साझा खेती', sub: 'उपकरण किराया' },
        ],
        stages: { vegetative: 'वानस्पतिक', flowering: 'फूल अवस्था', germination: 'अंकुरण', monitoring: 'निगरानी' },
        crops: {
            c1: { name: 'गेहूँ (HD-2967)', short: 'गेहूँ', next: 'कल सुबह ०६:०० बजे सिंचाई करें।' },
            c2: { name: 'सरसों (पूसा)', short: 'सरसों', next: 'पीले फूलों के नीचे माहू की जांच करें।' },
            c3: { name: 'लाल प्याज', short: 'प्याज', next: 'शाम को हल्का छिड़काव — पानी न भरने दें।' },
        },
        mandiCrops: { WHEAT: 'गेहूँ', MUSTARD: 'सरसों', ONION: 'प्याज', SOYBEAN: 'सोयाबीन' },
        alerts: [
            { title: 'फूल रही सरसों में माहू का ख़तरा बढ़ा', desc: 'नमी और २४°C तापमान में कीट बढ़ सकते हैं। नीम तेल ३ml/L सलाह।' },
            { title: '३६ घंटे में हल्की बारिश की संभावना', desc: 'प्लॉट B में यूरिया छिड़काव अभी रोकें।' },
        ],
        ledgerItems: ['यूरिया ४५ किग्रा × ४ बोरी', 'गेहूँ बीज अग्रिम बिक्री', 'डीजल — ट्यूबवेल पंप', 'पीएम-किसान किस्त'],
    },
    mr: {
        soilTag: (ac) => `${ac} एकर · काळी माती · रब्बी`,
        live: 'थेट',
        sample: 'नमुना',
        greet: 'नमस्कार रमेश · रब्बी हंगाम · दिवस ४८',
        headline: 'तुमचे ९ एकर, सध्याची स्थिती.',
        fieldMap: 'शेताचा नकाशा',
        tapPlot: 'प्लॉट निवडा',
        acUnit: 'एकर',
        moist: 'ओलावा',
        healthy: 'निरोगी',
        pestWatch: 'कीड लक्ष',
        needsAttention: 'लक्ष द्या',
        rainWord: 'पाऊस',
        windSoil: 'वारा ११ किमी/तास · माती २२°C',
        precip: '१२ तास पाऊस',
        window: '०७:१५–०९:३० वेळ',
        conditions: { clear: 'स्वच्छ सूर्यप्रकाश', monsoon: 'पावसाची सर', heatwave: 'उष्णतेची लाट' },
        verdicts: { clear: 'फवारणी योग्य', monsoon: 'फवारणी थांबवा', heatwave: 'सकाळी पाणी द्या' },
        keys: [
            { id: 'doctor', top: 'पाने तपासणी', sub: 'क्रॉप डॉक्टर', arrow: '↗', primary: true },
            { id: 'field', top: 'पाणी नियोजन', sub: 'सिंचन', arrow: '↗' },
            { id: 'khata', top: 'खर्च नोंदवा', sub: 'वही-खाते', arrow: '+' },
            { id: 'pool', top: 'बाजार भाव', sub: 'एपीएमसी दर', arrow: '↗' },
        ],
        standingCrops: 'उभी पिके',
        dayCycle: 'दिवस / चक्र',
        harvestIn: (d) => `काढणी ${d} दिवसांत`,
        scanLeaf: 'पान स्कॅन →',
        bahiCash: 'वही-खाते रोख',
        inWord: 'उत्पन्न',
        outWord: 'खर्च',
        mandiRates: 'एपीएमसी बाजार भाव',
        urgent: 'तातडीचे',
        watch: 'लक्ष ठेवा',
        brandSub: 'शेतकऱ्याचा साथी',
        askTitle: 'किसानमित्राला विचारा',
        askSub: 'बोलून विचारा',
        listeningTitle: 'ऐकत आहे…',
        listeningToast: '● ऐकत आहे… “मोहरीवरील मावा कसा रोखावा?”',
        askShort: 'विचारा',
        liveShort: 'थेट',
        dock: { home: 'होम', field: 'शेत', khata: 'खाते', pool: 'साझा' },
        nav: [
            { id: 'home', main: 'होम', sub: 'शेत सारांश' },
            { id: 'field', main: 'शेत', sub: 'उभी पिके' },
            { id: 'doctor', main: 'पाने तपासणी', sub: 'रोग ओळख' },
            { id: 'mandi', main: 'बाजार भाव', sub: 'ताजे दर' },
            { id: 'khata', main: 'वही-खाते', sub: 'जमा व खर्च' },
            { id: 'pool', main: 'साझा शेती', sub: 'अवजारे भाडे' },
        ],
        stages: { vegetative: 'वाढ अवस्था', flowering: 'फुलोरा', germination: 'उगवण', monitoring: 'देखरेख' },
        crops: {
            c1: { name: 'गहू (HD-2967)', short: 'गहू', next: 'उद्या सकाळी ०६:०० वाजता पाणी द्या.' },
            c2: { name: 'मोहरी (पुसा)', short: 'मोहरी', next: 'पिवळ्या फुलांखाली मावा तपासा.' },
            c3: { name: 'लाल कांदा', short: 'कांदा', next: 'संध्याकाळी हलके तुषार सिंचन करा.' },
        },
        mandiCrops: { WHEAT: 'गहू', MUSTARD: 'मोहरी', ONION: 'कांदा', SOYBEAN: 'सोयाबीन' },
        alerts: [
            { title: 'फुलोऱ्यातील मोहरीवर माव्याचा धोका', desc: 'ओलावा आणि २४°C वातावरणात कीड वाढू शकते. निंबोळी तेल ३ml/L फवारा.' },
            { title: '३६ तासांत हलक्या पावसाची शक्यता', desc: 'प्लॉट B मधील युरिया देणे थांबवा.' },
        ],
        ledgerItems: ['युरिया ४५ किलो × ४ पोती', 'गहू बियाणे आगाऊ विक्री', 'डिझेल — विहीर पंप', 'पीएम-किसान हप्ता'],
    },
};

const WEATHER_PRESETS = {
    clear: { temp: 31, rain: 14, hours: [0, 0, 1, 1, 2, 2, 1, 1, 0, 1, 2, 1] },
    monsoon: { temp: 24, rain: 82, hours: [4, 5, 6, 6, 5, 4, 5, 6, 5, 4, 3, 2] },
    heatwave: { temp: 39, rain: 4, hours: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0] },
};

const SAMPLE_CROPS = [
    { id: 'c1', name: 'Wheat (HD-2967)', stage: 'vegetative', acres: 5.0, day: 48, total: 120, status: 'Healthy', statusColor: 'green', next: 'Crown root irrigation due 06:00 tomorrow.' },
    { id: 'c2', name: 'Mustard (Pusa)', stage: 'flowering', acres: 2.5, day: 67, total: 110, status: 'Needs Attention', statusColor: 'yellow', next: 'Inspect yellow undersides for aphid colonies.' },
    { id: 'c3', name: 'Red Onion', stage: 'germination', acres: 1.5, day: 19, total: 105, status: 'Healthy', statusColor: 'green', next: 'Light evening sprinkler cycle — avoid pooling.' },
];

const SAMPLE_MANDI = [
    { crop: 'WHEAT', price: 2425, delta: '+1.8%', dir: 'up', mandi: 'Lasalgaon' },
    { crop: 'MUSTARD', price: 5650, delta: '+0.4%', dir: 'up', mandi: 'Niphad' },
    { crop: 'ONION', price: 1840, delta: '-3.1%', dir: 'down', mandi: 'Pimpalgaon' },
    { crop: 'SOYBEAN', price: 4380, delta: '0.0%', dir: 'flat', mandi: 'Nashik' },
];

const SAMPLE_ALERTS = [
    { id: 'a1', kind: 'pest', title: 'Aphid pressure rising in Flowering Mustard', desc: 'Humidity + 24°C window favors colony spread. Neem oil 3ml/L advisory.', sev: 'URGENT' },
    { id: 'a2', kind: 'rain', title: 'Passing western disturbance in 36 hrs', desc: 'Hold urea top-dressing on Plot B until morning wind settles.', sev: 'WATCH' },
];

const SAMPLE_LEDGER = [
    { date: '28 DEC', item: 'Urea 45kg × 4 bags', cat: 'INPUT', debit: 1080, credit: 0 },
    { date: '24 DEC', item: 'Wheat seed advance sale', cat: 'MANDI', debit: 0, credit: 28500 },
    { date: '19 DEC', item: 'Diesel — tube well pump', cat: 'FUEL', debit: 2400, credit: 0 },
    { date: '12 DEC', item: 'PM-KISAN installment', cat: 'SCHEME', debit: 0, credit: 2000 },
];

const formatLabel = (str = '') =>
    String(str).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const DesignPrototype = () => {
    const [viewMode, setViewMode] = useState('split'); // 'split' | 'a' | 'b'
    const [weatherMode, setWeatherMode] = useState('clear');
    const [lang, setLang] = useState('en');
    const [liveStats, setLiveStats] = useState(null);
    const [liveFinance, setLiveFinance] = useState(null);
    const [usingLive, setUsingLive] = useState(false);

    // Interactive states inside Prototype A
    const [expandedCrop, setExpandedCrop] = useState('c2');
    const [dockTab, setDockTab] = useState('home');
    const [listening, setListening] = useState(false);
    const [alertOpen, setAlertOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);

    // Interactive states inside Prototype B
    const [selectedPlot, setSelectedPlot] = useState(0);
    const [almanacTab, setAlmanacTab] = useState('I. FIELD');

    // Load prototype-only Google Fonts without modifying global index.html yet
    useEffect(() => {
        const fontId = 'dp-prototype-fonts';
        if (!document.getElementById(fontId)) {
            const link = document.createElement('link');
            link.id = fontId;
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,800&family=IBM+Plex+Mono:wght@400;500;600;700&family=Martian+Mono:wght@400;600;700&family=Mukta:wght@400;500;600;700&family=Rozha+One&display=swap';
            document.head.appendChild(link);
        }
    }, []);

    // Fetch real backend data cleanly
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [sRes, fRes] = await Promise.all([
                    fetch('/api/v1/dashboard/stats'),
                    fetch('/api/v1/dashboard/finance'),
                ]);
                if (!sRes.ok || !fRes.ok) return;
                const [sJson, fJson] = await Promise.all([sRes.json(), fRes.json()]);
                if (!cancelled) {
                    setLiveStats(sJson);
                    setLiveFinance(fJson);
                    setUsingLive(true);
                }
            } catch {
                // Keep clean sample preview data if backend isn't reachable
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const areaName =
        liveStats?.weather?.location?.district ||
        liveStats?.weather?.location?.village ||
        'Nashik';

    const crops = (liveStats?.active_crops_preview?.length
        ? liveStats.active_crops_preview.map((c, idx) => ({
            id: c.id || `live-${idx}`,
            name: formatLabel(c.name || 'Crop'),
            stage: formatLabel(c.status || 'vegetative'),
            acres: [5.0, 2.5, 1.5][idx % 3],
            day: [48, 67, 19][idx % 3],
            total: 120,
            status: formatLabel(c.status || 'Monitoring'),
            statusColor: c.statusColor || 'green',
            next: c.planted || 'Live record synced from farm database.',
        }))
        : SAMPLE_CROPS);

    const mandiRows = (liveStats?.market_prices?.length
        ? liveStats.market_prices.slice(0, 4).map((m) => ({
            crop: String(m.crop || '').toUpperCase(),
            price: m.price,
            delta: m.trend || '0%',
            dir: m.trendDir || 'flat',
            mandi: 'APMC',
        }))
        : SAMPLE_MANDI);

    const alerts = (liveStats?.alerts_preview?.length
        ? liveStats.alerts_preview.slice(0, 2).map((a, i) => ({
            id: a.id || `al-${i}`,
            kind: a.iconType === 'weather' ? 'rain' : 'pest',
            title: a.title,
            desc: a.desc,
            sev: a.type === 'critical' ? 'URGENT' : 'WATCH',
        }))
        : SAMPLE_ALERTS);

    const revNum = Number(liveFinance?.revenue ?? 30500);
    const expNum = Number(liveFinance?.expenses ?? 3480);
    const netNum = revNum - expNum;
    const cashSum = Math.max(revNum + expNum, 1);
    const inPct = Math.round((revNum / cashSum) * 100);
    const outPct = 100 - inPct;

    const ledgerRows = (liveFinance?.recent_transactions?.length
        ? liveFinance.recent_transactions.slice(0, 4).map((tx) => {
            const amt = Math.abs(Number(tx.amount || 0));
            const isInc = /inc|credit|आय/i.test(String(tx.type || ''));
            return {
                date: String(tx.date || 'LIVE').slice(0, 10).toUpperCase(),
                item: formatLabel(tx.description || tx.category || 'Entry'),
                cat: String(tx.category || 'FARM').toUpperCase().slice(0, 8),
                debit: isInc ? 0 : amt,
                credit: isInc ? amt : 0,
            };
        })
        : SAMPLE_LEDGER);

    const copy = KOS_COPY[lang] || KOS_COPY.en;
    const weatherPreset = WEATHER_PRESETS[weatherMode];
    const totalAcres = crops.slice(0, 3).reduce((s, c) => s + Number(c.acres || 0), 0).toFixed(1);
    const translateStage = (s = '') => {
        const key = String(s).toLowerCase();
        if (key.includes('flower')) return copy.stages.flowering;
        if (key.includes('germ')) return copy.stages.germination;
        if (key.includes('veg')) return copy.stages.vegetative;
        return copy.stages.monitoring;
    };
    const translateCropName = (crop) => copy.crops[crop.id]?.name || crop.name;
    const translateCropShort = (crop) => copy.crops[crop.id]?.short || crop.name.split(' ')[0];
    const translateCropNext = (crop) => copy.crops[crop.id]?.next || crop.next;
    const translateCropStatus = (crop) => (crop.statusColor === 'yellow' || crop.statusColor === 'orange') ? copy.needsAttention : copy.healthy;
    const translateMandiCrop = (name = '') => copy.mandiCrops[String(name).toUpperCase()] || name;
    const activeAlert = liveStats?.alerts_preview?.length ? alerts[0] : {
        ...alerts[0],
        title: copy.alerts[0].title,
        desc: copy.alerts[0].desc,
    };
    const localizedLedger = liveFinance?.recent_transactions?.length
        ? ledgerRows
        : ledgerRows.map((row, idx) => ({ ...row, item: copy.ledgerItems[idx] || row.item }));

    const activePlot = crops[selectedPlot % crops.length] || SAMPLE_CROPS[0];
    const plotWidths = [52, 28, 20];

    return (
        <div className="dp-root">
            {/* Thin Lab Control Strip */}
            <header className="dp-lab-bar">
                <div className="dp-lab-group">
                    <span className="dp-lab-brand">Design Lab · Prototype</span>
                    <button type="button" className={`dp-lab-btn ${viewMode === 'split' ? 'active' : ''}`} onClick={() => setViewMode('split')}>Split A | B</button>
                    <button type="button" className={`dp-lab-btn ${viewMode === 'a' ? 'active' : ''}`} onClick={() => setViewMode('a')}>Focus A: Krishi OS</button>
                    <button type="button" className={`dp-lab-btn ${viewMode === 'b' ? 'active' : ''}`} onClick={() => setViewMode('b')}>Focus B: Bahi-Khata</button>
                </div>

                <div className="dp-lab-group">
                    <span style={{ opacity: 0.55 }}>A-SKY:</span>
                    <button type="button" className={`dp-lab-btn weather ${weatherMode === 'clear' ? 'active' : ''}`} onClick={() => setWeatherMode('clear')}>Clear 31°</button>
                    <button type="button" className={`dp-lab-btn weather ${weatherMode === 'monsoon' ? 'active' : ''}`} onClick={() => setWeatherMode('monsoon')}>Monsoon 24°</button>
                    <button type="button" className={`dp-lab-btn weather ${weatherMode === 'heatwave' ? 'active' : ''}`} onClick={() => setWeatherMode('heatwave')}>Heat 39°</button>
                    <span className="dp-lab-status">
                        <span className="dp-lab-dot" />
                        {usingLive ? 'LIVE API' : 'SAMPLE PREVIEW'}
                    </span>
                    <Link to="/dashboard" className="dp-lab-btn" style={{ textDecoration: 'none' }}>← Current UI</Link>
                </div>
            </header>

            {/* Split / Focused Comparison Stage */}
            <div className={`dp-stage ${viewMode === 'a' ? 'focus-a' : viewMode === 'b' ? 'focus-b' : ''}`}>

                {/* =========================================================
                    DIRECTION A: KRISHI OS — Atmospheric Daylight Instrument
                   ========================================================= */}
                {viewMode !== 'b' && (
                    <section className="dp-pane" aria-label="Direction A: Krishi OS">
                        <div className="dp-pane-tag">
                            <span>Direction A — Krishi OS (Sky × Crop Surface × Black-Loam Earth Plate)</span>
                            <span>Bricolage + Martian Mono + Mukta</span>
                        </div>

                        <div className={`kos kos--${weatherMode}`}>
                            {/* Live rain sheen overlay when Monsoon mode is selected */}
                            {weatherMode === 'monsoon' && (
                                <svg className="kos-rain-overlay" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
                                    {Array.from({ length: 28 }).map((_, i) => (
                                        <line
                                            key={i}
                                            className="kos-rain-line"
                                            x1={i * 24}
                                            y1={(i * 37) % 300}
                                            x2={i * 24 - 14}
                                            y2={((i * 37) % 300) + 46}
                                            stroke="#1b1510"
                                            strokeWidth="1"
                                            style={{ animationDelay: `${(i % 7) * 0.16}s` }}
                                        />
                                    ))}
                                </svg>
                            )}

                            <div className="kos-upper">
                                {/* Whisper-quiet editorial top rail */}
                                <div className="kos-rail">
                                    <div className="kos-rail-id">
                                        <span className="kos-mark">K</span>
                                        <span>Krishi OS</span>
                                        <span className="kos-rail-sep">·</span>
                                        <span className="kos-rail-meta">{areaName}</span>
                                        <span className="kos-rail-sep">·</span>
                                        <span className="kos-rail-meta kos-mono" style={{ fontSize: '0.76rem' }}>{totalAcres} {copy.acUnit}</span>
                                    </div>
                                    <div className="kos-rail-right">
                                        <span className="kos-signal-dot" title={copy.live} />
                                        <div className="kos-lang-switch" role="group" aria-label="Language switch">
                                            {[{ code: 'en', label: 'EN' }, { code: 'hi', label: 'हिं' }, { code: 'mr', label: 'मर' }].map((l) => (
                                                <button
                                                    key={l.code}
                                                    type="button"
                                                    className={`kos-lang-btn ${lang === l.code ? 'active' : ''}`}
                                                    onClick={() => setLang(l.code)}
                                                >
                                                    {lang === l.code && (
                                                        <motion.span
                                                            layoutId="kosLangPill"
                                                            className="kos-lang-pill"
                                                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                                        />
                                                    )}
                                                    {l.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Unified Opening Horizon Stage: Surveyed Polygon Farm Map + Open-air Weather */}
                                <div className="kos-stage-top">
                                    <div className="kos-farm-lead">
                                        <div>
                                            <div className="kos-headline-hi">{copy.greet}</div>
                                            <div className="kos-headline-main">{copy.headline}</div>
                                        </div>

                                        {/* Sculpted Asymmetric Farmland Polygons separated by earthen bund ridges */}
                                        <div className="kos-parcel-band">
                                            <div className="kos-parcel-head">
                                                <span>{copy.fieldMap}</span>
                                                <span style={{ fontWeight: 500, opacity: 0.65 }}>{copy.tapPlot}</span>
                                            </div>
                                            <svg viewBox="0 0 432 114" width="100%" style={{ display: 'block' }} role="img" aria-label="Interactive surveyed farmland map">
                                                <defs>
                                                    <linearGradient id="kosSoilSlope" x1="0" y1="0" x2="1" y2="1">
                                                        <stop offset="0%" stopColor="#32271d" />
                                                        <stop offset="100%" stopColor="#201811" />
                                                    </linearGradient>
                                                    <linearGradient id="kosSoilSel" x1="0" y1="0" x2="1" y2="1">
                                                        <stop offset="0%" stopColor="#433222" />
                                                        <stop offset="100%" stopColor="#281d14" />
                                                    </linearGradient>
                                                    <pattern id="kosFurrow" width="11" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)">
                                                        <line x1="0" y1="4.5" x2="11" y2="4.5" stroke="#7ed957" strokeWidth="1" opacity="0.26" />
                                                    </pattern>
                                                    <pattern id="kosMustardHatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
                                                        <line x1="0" y1="0" x2="0" y2="9" stroke="#f5b726" strokeWidth="1.15" opacity="0.32" />
                                                    </pattern>
                                                    <pattern id="kosOnionDots" width="9" height="9" patternUnits="userSpaceOnUse">
                                                        <circle cx="4.5" cy="4.5" r="1.35" fill="#e5aeb6" opacity="0.4" />
                                                    </pattern>
                                                </defs>
                                                {/* Subtle ground shadow plane */}
                                                <path d="M6 12 L428 4 L424 109 L2 106 Z" fill="rgba(27,21,16,0.09)" />
                                                {crops.slice(0, 3).map((plot, idx) => {
                                                    const polygons = [
                                                        { pts: '6,12 222,6 206,104 2,102', tx: 18, ty: 29 },
                                                        { pts: '230,6 340,4 326,106 214,104', tx: 237, ty: 27 },
                                                        { pts: '348,4 428,6 420,107 334,106', tx: 353, ty: 27 },
                                                    ];
                                                    const poly = polygons[idx];
                                                    const isSel = expandedCrop === plot.id;
                                                    const isWarn = plot.statusColor === 'yellow' || plot.statusColor === 'orange';
                                                    const pat = idx === 0 ? 'url(#kosFurrow)' : idx === 1 ? 'url(#kosMustardHatch)' : 'url(#kosOnionDots)';
                                                    const moist = [68, 42, 74][idx % 3];
                                                    return (
                                                        <g key={plot.id} onClick={() => setExpandedCrop(plot.id)} style={{ cursor: 'pointer' }}>
                                                            <polygon
                                                                points={poly.pts}
                                                                fill={isSel ? 'url(#kosSoilSel)' : 'url(#kosSoilSlope)'}
                                                                stroke={isWarn ? '#e05a2b' : isSel ? '#f5b726' : 'rgba(243,236,224,0.16)'}
                                                                strokeWidth={isSel ? '2.4' : '1'}
                                                                strokeLinejoin="round"
                                                            />
                                                            <polygon points={poly.pts} fill={pat} strokeLinejoin="round" />
                                                            <text x={poly.tx} y={poly.ty} fontFamily="Martian Mono, monospace" fontSize="8" fontWeight="600" fill="#f5b726">
                                                                {plot.acres} {copy.acUnit}
                                                            </text>
                                                            <text x={poly.tx} y={poly.ty + 21} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="15.5" fontWeight="800" fill="#f7f1e6">
                                                                {translateCropShort(plot)}
                                                            </text>
                                                            <text x={poly.tx} y={poly.ty + 39} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="9" fill="rgba(243,236,224,0.72)">
                                                                {copy.moist} {moist}%
                                                            </text>
                                                            <text x={poly.tx} y={poly.ty + 62} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="8.8" fontWeight="700" fill={isWarn ? '#ff7a52' : '#8ce063'}>
                                                                ● {isWarn ? copy.pestWatch : copy.healthy}
                                                            </text>
                                                        </g>
                                                    );
                                                })}
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Right: Open-air Weather + Spray Verdict + Smooth Interpolated Sun Arc */}
                                    <div className="kos-weather-instrument">
                                        <div className="kos-wi-top">
                                            <div>
                                                <div className="kos-temp-compact kos-mono">{weatherPreset.temp}°</div>
                                                <div style={{ fontSize: '0.86rem', fontWeight: 700, marginTop: '6px', color: '#1b1510' }}>
                                                    {copy.conditions[weatherMode]}
                                                </div>
                                                <div style={{ fontSize: '0.74rem', color: 'rgba(27,21,16,0.62)', marginTop: '2px' }}>
                                                    <span className="kos-mono" style={{ fontSize: '0.7rem' }}>{weatherPreset.rain}%</span> {copy.rainWord.toLowerCase()} · {copy.windSoil.toLowerCase()}
                                                </div>
                                            </div>
                                            <span className={`kos-verdict ${weatherMode === 'monsoon' ? 'hold' : weatherMode === 'heatwave' ? 'warn' : ''}`}>
                                                {copy.verdicts[weatherMode]}
                                            </span>
                                        </div>

                                        <div className="kos-matrix-box">
                                            <div className="kos-matrix-head" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '0.74rem', fontWeight: 600 }}>
                                                <span>{copy.precip}</span>
                                                <span style={{ opacity: 0.72 }}>{copy.window}</span>
                                            </div>
                                            <div className="kos-matrix-grid">
                                                {weatherPreset.hours.map((level, idx) => (
                                                    <div className="kos-matrix-col" key={idx}>
                                                        {[1, 2, 3, 4, 5, 6].map((row) => (
                                                            <span
                                                                key={row}
                                                                className={`kos-dot ${row <= level ? `on ${weatherMode === 'monsoon' ? 'wet' : weatherMode === 'heatwave' ? 'hot' : ''}` : ''}`}
                                                            />
                                                        ))}
                                                        <span className="kos-matrix-lbl kos-mono">{String(6 + idx * 2).padStart(2, '0')}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(27,21,16,0.12)' }}>
                                            <svg width="118" height="26" viewBox="0 0 118 26" fill="none" aria-hidden="true">
                                                <path d="M6 22 Q59 -8 112 22" stroke="rgba(27,21,16,0.22)" strokeWidth="1.3" strokeDasharray="3 3" />
                                                <motion.circle
                                                    animate={{
                                                        cx: weatherMode === 'monsoon' ? 42 : weatherMode === 'heatwave' ? 68 : 82,
                                                        cy: weatherMode === 'monsoon' ? 11 : weatherMode === 'heatwave' ? 7 : 10,
                                                    }}
                                                    transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                                                    r="4.8"
                                                    fill={weatherMode === 'monsoon' ? '#64748b' : weatherMode === 'heatwave' ? '#c8431b' : '#e59c0b'}
                                                    stroke="#1b1510"
                                                    strokeWidth="1.3"
                                                />
                                            </svg>
                                            <span className="kos-mono" style={{ fontSize: '0.68rem', opacity: 0.65 }}>
                                                06:54 → 18:11
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Open Tactile Action Chips */}
                                <div className="kos-key-strip">
                                    {copy.keys.map((k) => (
                                        <button
                                            key={k.id}
                                            type="button"
                                            className={`kos-key ${k.primary ? 'primary' : ''}`}
                                            onClick={() => (k.primary ? setListening(true) : setDockTab(k.id))}
                                        >
                                            <div>
                                                <div className="kos-key-hi">{k.top}</div>
                                                <div className="kos-key-en">{k.sub}</div>
                                            </div>
                                            <span className="kos-key-arrow">{k.arrow}</span>
                                        </button>
                                    ))}
                                </div>

                                {/* Compact Clickable Sonar Alert Ticker with smooth detail reveal */}
                                <div
                                    className="kos-sonar kos-sonar-compact"
                                    onClick={() => setAlertOpen((v) => !v)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setAlertOpen((v) => !v); }}
                                >
                                    <div className="kos-sonar-ring" aria-hidden="true">
                                        <span className="kos-sonar-core" />
                                    </div>
                                    <div className="kos-sonar-text">
                                        <span className="kos-sonar-title" style={{ fontSize: '0.86rem' }}>{activeAlert.title}</span>
                                        <AnimatePresence initial={false}>
                                            {alertOpen && (
                                                <motion.span
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    transition={{ duration: 0.22 }}
                                                    className="kos-sonar-sub"
                                                    style={{ overflow: 'hidden', display: 'block' }}
                                                >
                                                    {activeAlert.desc}
                                                </motion.span>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                    <span className="kos-sonar-badge">{activeAlert.sev === 'URGENT' ? copy.urgent : copy.watch}</span>
                                </div>

                                {/* Standing Crop Strips with rounded micro-ticks + spring accordion */}
                                <div className="kos-section-bar">
                                    <span>{copy.standingCrops}</span>
                                    <span style={{ fontSize: '0.76rem', fontWeight: 500, opacity: 0.65 }}>{copy.dayCycle}</span>
                                </div>
                                <div className="kos-crops">
                                    {crops.map((crop, idx) => {
                                        const totalTicks = 24;
                                        const filledCount = Math.max(1, Math.min(totalTicks, Math.round((crop.day / crop.total) * totalTicks)));
                                        const isOpen = expandedCrop === crop.id;
                                        const segTone = crop.statusColor === 'yellow' || crop.statusColor === 'orange' ? 'warn' : 'ok';
                                        const moistPct = [68, 42, 74][idx % 3];
                                        const daysLeft = Math.max(0, crop.total - crop.day);
                                        return (
                                            <div
                                                key={crop.id}
                                                className={`kos-crop-row ${isOpen ? 'selected' : ''}`}
                                                onClick={() => setExpandedCrop(isOpen ? null : crop.id)}
                                            >
                                                <div className="kos-crop-main">
                                                    <GrowthStageGlyph stage={crop.stage} statusColor={crop.statusColor} name={crop.name} index={idx} />
                                                    <div style={{ minWidth: 0 }}>
                                                        <div className="kos-crop-name">
                                                            <span>{translateCropName(crop)}</span>
                                                            <span className="kos-crop-acres">{crop.acres} {copy.acUnit}</span>
                                                        </div>
                                                        <div className="kos-crop-stage">{translateStage(crop.stage)}</div>
                                                        <div className="kos-seg-bar" aria-hidden="true">
                                                            {Array.from({ length: totalTicks }).map((_, i) => (
                                                                <span
                                                                    key={i}
                                                                    className={`kos-seg ${i < filledCount ? `filled ${segTone}` : ''} ${i === filledCount - 1 ? 'today' : ''}`}
                                                                />
                                                            ))}
                                                        </div>
                                                        <div className="kos-crop-meta-pills">
                                                            <span>{copy.moist} <strong className="kos-mono" style={{ fontSize: '0.72rem' }}>{moistPct}%</strong></span>
                                                            <span>{copy.harvestIn(daysLeft)}</span>
                                                        </div>
                                                    </div>
                                                    <div className="kos-crop-metric">
                                                        <div className="kos-crop-days kos-mono">{crop.day}<span style={{ fontSize: '0.72rem', opacity: 0.45 }}>/{crop.total}</span></div>
                                                        <div className="kos-crop-state" style={{ color: segTone === 'warn' ? '#b33412' : '#1f4f2b' }}>
                                                            {translateCropStatus(crop)}
                                                        </div>
                                                    </div>
                                                </div>
                                                <AnimatePresence initial={false}>
                                                    {isOpen && (
                                                        <motion.div
                                                            initial={{ opacity: 0, height: 0 }}
                                                            animate={{ opacity: 1, height: 'auto' }}
                                                            exit={{ opacity: 0, height: 0 }}
                                                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                                            style={{ overflow: 'hidden' }}
                                                        >
                                                            <div className="kos-crop-expand">
                                                                <span>{translateCropNext(crop)}</span>
                                                                <button
                                                                    type="button"
                                                                    className="kos-action-chip"
                                                                    onClick={(e) => { e.stopPropagation(); setSheetOpen(true); }}
                                                                >
                                                                    {copy.scanLeaf}
                                                                </button>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 3-Layer Topographic Contour Ridge transitioning Sky Surface → Carved Black-Loam Soil */}
                            <svg className="kos-furrow-divider" viewBox="0 0 1200 36" preserveAspectRatio="none" aria-hidden="true">
                                <path d="M0,22 C180,4 360,30 580,14 C800,0 1000,26 1200,10 L1200,36 L0,36 Z" fill="rgba(166,119,68,0.28)" />
                                <path d="M0,28 C220,10 420,34 660,18 C900,4 1080,28 1200,16 L1200,36 L0,36 Z" fill="rgba(90,56,32,0.5)" />
                                <path d="M0,32 C260,16 520,35 760,22 C960,12 1100,29 1200,20 L1200,36 L0,36 Z" fill="#251c14" />
                            </svg>

                            {/* Carved Subterranean Black-Loam Plate: Cash Drum + Mandi Tuner + Inner-Page Specimens */}
                            <div className="kos-earth-plate">
                                <div className="kos-bottom-duo">
                                    <div>
                                        <div className="kos-section-bar">
                                            <span>{copy.bahiCash}</span>
                                            <span className="kos-mono" style={{ fontSize: '0.72rem', opacity: 0.78 }}>{inPct}%</span>
                                        </div>
                                        <div className="kos-drum-val kos-mono">
                                            {netNum >= 0 ? '+' : '−'}₹{Math.abs(netNum).toLocaleString('en-IN')}
                                        </div>
                                        <div className="kos-split-track">
                                            <motion.div
                                                className="kos-split-in"
                                                animate={{ width: `${inPct}%` }}
                                                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                            />
                                            <motion.div
                                                className="kos-split-out"
                                                animate={{ width: `${outPct}%` }}
                                                transition={{ type: 'spring', stiffness: 120, damping: 22 }}
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'rgba(243,236,224,0.72)' }}>
                                            <span>{copy.inWord} <strong className="kos-mono" style={{ fontSize: '0.7rem' }}>₹{revNum.toLocaleString('en-IN')}</strong></span>
                                            <span>{copy.outWord} <strong className="kos-mono" style={{ fontSize: '0.7rem' }}>₹{expNum.toLocaleString('en-IN')}</strong></span>
                                        </div>
                                        <div className="kos-last-tx">
                                            {localizedLedger.slice(0, 2).map((tx, i) => (
                                                <div className="kos-last-tx-row" key={i}>
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{tx.item}</span>
                                                    <span className="kos-mono" style={{ color: tx.credit ? '#8ce063' : '#ff7a52', fontWeight: 700, flexShrink: 0, fontSize: '0.72rem' }}>
                                                        {tx.credit ? `+₹${tx.credit.toLocaleString('en-IN')}` : `−₹${tx.debit.toLocaleString('en-IN')}`}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="kos-section-bar">
                                            <span>{copy.mandiRates}</span>
                                            <span style={{ fontSize: '0.72rem', fontWeight: 600, opacity: 0.65 }}>{liveStats?.market_prices?.length ? copy.live : copy.sample}</span>
                                        </div>
                                        <div className="kos-tuner">
                                            {mandiRows.map((m) => (
                                                <div className="kos-tuner-row" key={m.crop}>
                                                    <span><strong>{translateMandiCrop(m.crop)}</strong> <span style={{ opacity: 0.56, fontSize: '0.74rem' }}>{m.mandi}</span></span>
                                                    <span className="kos-mono" style={{ fontSize: '0.74rem' }}>
                                                        ₹{m.price}{' '}
                                                        <span className={m.dir === 'up' ? 'kos-tuner-up' : m.dir === 'down' ? 'kos-tuner-down' : ''}>
                                                            {m.dir === 'up' ? '▲' : m.dir === 'down' ? '▼' : '─'} {m.delta}
                                                        </span>
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Compact Inner-Page UI Primitive Specimens */}
                                <div className="kos-specimens">
                                    <div className="kos-section-bar" style={{ marginBottom: 4 }}>
                                        <span>{lang === 'hi' ? 'आंतरिक पृष्ठ घटक (नमूना)' : lang === 'mr' ? 'अंतर्गत पृष्ठ घटक (नमुना)' : 'Inner-page UI specimens'}</span>
                                        <span style={{ fontSize: '0.72rem', fontWeight: 500, opacity: 0.56 }}>
                                            {lang === 'hi' ? 'फ़ॉर्म · बटन · शीट' : lang === 'mr' ? 'फॉर्म · बटणे · शीट' : 'Forms · Actions · Sheet'}
                                        </span>
                                    </div>
                                    <div className="kos-spec-grid">
                                        <div>
                                            <label className="kos-field-label" htmlFor="kosSpecCrop">
                                                {lang === 'hi' ? 'फ़सल चुनें' : lang === 'mr' ? 'पीक निवडा' : 'Select crop'}
                                            </label>
                                            <select id="kosSpecCrop" className="kos-select" defaultValue="wheat">
                                                <option value="wheat">{copy.crops.c1.name}</option>
                                                <option value="mustard">{copy.crops.c2.name}</option>
                                                <option value="onion">{copy.crops.c3.name}</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="kos-field-label" htmlFor="kosSpecAmt">
                                                {lang === 'hi' ? 'राशि (₹)' : lang === 'mr' ? 'रक्कम (₹)' : 'Amount (₹)'}
                                            </label>
                                            <input id="kosSpecAmt" className="kos-input kos-mono" type="text" defaultValue="1,080" />
                                        </div>
                                        <div className="kos-btn-row">
                                            <button type="button" className="kos-btn-brass" onClick={() => setSheetOpen(true)}>
                                                {lang === 'hi' ? 'पुष्टि शीट देखें' : lang === 'mr' ? 'पुष्टी शीट पहा' : 'Preview Sheet'}
                                            </button>
                                            <button type="button" className="kos-btn-ghost">
                                                {lang === 'hi' ? 'रद्द करें' : lang === 'mr' ? 'रद्द करा' : 'Cancel'}
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                                            <span className="kos-field-label" style={{ marginBottom: 0 }}>
                                                {lang === 'hi' ? 'लोडिंग स्थिति' : lang === 'mr' ? 'लोडिंग स्थिती' : 'Loading shimmer'}
                                            </span>
                                            <div className="kos-skeleton" style={{ width: '92%' }} />
                                            <div className="kos-skeleton" style={{ width: '64%' }} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <AnimatePresence>
                                {listening && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 8 }}
                                        transition={{ duration: 0.2 }}
                                        className="kos-listening-toast"
                                    >
                                        {copy.listeningToast}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Confirmation Sheet Modal Specimen */}
                            <AnimatePresence>
                                {sheetOpen && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="kos-sheet-backdrop"
                                        onClick={() => setSheetOpen(false)}
                                    >
                                        <motion.div
                                            initial={{ opacity: 0, y: 20, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 12, scale: 0.97 }}
                                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                                            className="kos-sheet"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <h3 className="kos-sheet-title">
                                                {lang === 'hi' ? 'रिकॉर्ड सहेजने की पुष्टि करें' : lang === 'mr' ? 'नोंद जतन करण्याची पुष्टी करा' : 'Confirm farm record update'}
                                            </h3>
                                            <p className="kos-sheet-body">
                                                {lang === 'hi'
                                                    ? 'यह परिवर्तन आपके MongoDB बही-खाता रिकॉर्ड में तुरंत जुड़ जाएगा।'
                                                    : lang === 'mr'
                                                        ? 'हा बदल तुमच्या MongoDB वही-खाते नोंदीत लगेच जतन होईल.'
                                                        : 'This writes directly to your MongoDB farm ledger and updates your cash balance.'}
                                            </p>
                                            <div className="kos-btn-row">
                                                <button type="button" className="kos-btn-brass" onClick={() => setSheetOpen(false)}>
                                                    {lang === 'hi' ? 'हाँ, सहेजें' : lang === 'mr' ? 'होय, जतन करा' : 'Save record'}
                                                </button>
                                                <button type="button" className="kos-btn-ghost" onClick={() => setSheetOpen(false)}>
                                                    {lang === 'hi' ? 'वापस जाएँ' : lang === 'mr' ? 'मागे जा' : 'Go back'}
                                                </button>
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Desktop Floating Hover-Expand Sidebar Dock with layoutId active indicator */}
                            <aside className="kos-side-dock" aria-label="Krishi OS Sidebar Dock">
                                <div>
                                    <div className="kos-sd-brand">
                                        <span className="kos-sd-badge">K</span>
                                        <span className="kos-sd-brand-text">
                                            Krishi OS
                                            <span className="kos-sd-brand-sub">{copy.brandSub}</span>
                                        </span>
                                    </div>

                                    <nav className="kos-sd-nav">
                                        {copy.nav.map((item) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className={`kos-sd-item ${dockTab === item.id ? 'active' : ''}`}
                                                onClick={() => setDockTab(item.id)}
                                                title={item.main}
                                            >
                                                {dockTab === item.id && (
                                                    <motion.span
                                                        layoutId="kosDockActive"
                                                        className="kos-sd-active-bg"
                                                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                                    />
                                                )}
                                                <span className="kos-sd-icon"><DockGlyph kind={item.id} /></span>
                                                <span className="kos-sd-label">
                                                    <span className="kos-sd-label-en">{item.main}</span>
                                                    <span className="kos-sd-label-hi">{item.sub}</span>
                                                </span>
                                            </button>
                                        ))}
                                    </nav>
                                </div>

                                <button
                                    type="button"
                                    className={`kos-sd-voice ${listening ? 'listening' : ''}`}
                                    onClick={() => setListening((v) => !v)}
                                    aria-label="Toggle voice assistant"
                                >
                                    <span className="kos-sd-wave" aria-hidden="true">
                                        <span className="kos-wave-bar" />
                                        <span className="kos-wave-bar" />
                                        <span className="kos-wave-bar" />
                                    </span>
                                    <span className="kos-sd-voice-label">
                                        <span className="kos-sd-voice-title">{listening ? copy.listeningTitle : copy.askTitle}</span>
                                        <span className="kos-sd-voice-sub">{copy.askSub}</span>
                                    </span>
                                </button>
                            </aside>

                            {/* Mobile Floating Bottom Voice Dock (hidden on desktop / wide panes) */}
                            <nav className="kos-dock" aria-label="Krishi OS Mobile Dock">
                                <button type="button" className={`kos-dock-btn ${dockTab === 'home' ? 'active' : ''}`} onClick={() => setDockTab('home')}>{copy.dock.home}</button>
                                <button type="button" className={`kos-dock-btn ${dockTab === 'field' ? 'active' : ''}`} onClick={() => setDockTab('field')}>{copy.dock.field}</button>
                                <button
                                    type="button"
                                    className={`kos-voice-orb ${listening ? 'listening' : ''}`}
                                    onClick={() => setListening((v) => !v)}
                                    aria-label="Toggle voice assistant"
                                >
                                    <span className="kos-wave-bar" />
                                    <span className="kos-wave-bar" />
                                    <span className="kos-wave-bar" />
                                    <span className="kos-wave-bar" />
                                    <span style={{ marginLeft: '3px' }}>{listening ? copy.liveShort : copy.askShort}</span>
                                </button>
                                <button type="button" className={`kos-dock-btn ${dockTab === 'khata' ? 'active' : ''}`} onClick={() => setDockTab('khata')}>{copy.dock.khata}</button>
                                <button type="button" className={`kos-dock-btn ${dockTab === 'pool' ? 'active' : ''}`} onClick={() => setDockTab('pool')}>{copy.dock.pool}</button>
                            </nav>
                        </div>
                    </section>
                )}

                {/* =========================================================
                    DIRECTION B: BAHI-KHATA ALMANAC — Broadsheet & Ledger
                   ========================================================= */}
                {viewMode !== 'a' && (
                    <section className="dp-pane" aria-label="Direction B: Bahi-Khata Almanac">
                        <div className="dp-pane-tag">
                            <span>Direction B — Bahi-Khata Almanac (Broadsheet & Ledger)</span>
                            <span>Fraunces + Rozha One + IBM Plex Mono • Warli Stamps</span>
                        </div>

                        <div className="bka">
                            {/* Panchang / Newspaper Masthead */}
                            <div className="bka-meta-strip">
                                <span>RABI EDITION • विक्रम संवत २०८३</span>
                                <span>{areaName.toUpperCase()} • {weatherPreset.temp}°C • {weatherPreset.rain}% RAIN</span>
                            </div>

                            <div className="bka-masthead">
                                <span className="bka-wordmark">KisanMitra.</span>
                                <span className="bka-wordmark-hi">किसान बही</span>
                            </div>

                            <nav className="bka-index-nav" aria-label="Almanac Index">
                                {['I. FIELD', 'II. DOCTOR', 'III. MANDI', 'IV. KHATA', 'V. POOL', 'VI. VOICE'].map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        className={`bka-index-item ${almanacTab === tab ? 'active' : ''}`}
                                        onClick={() => setAlmanacTab(tab)}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </nav>

                            {/* Calm Mandi Wire Tape */}
                            <div className="bka-wire">
                                <span className="bka-wire-tag">APMC WIRE</span>
                                {mandiRows.map((m) => (
                                    <span key={m.crop}>
                                        {m.crop} ₹{m.price}{' '}
                                        <span className={m.dir === 'up' ? 'bka-wire-up' : m.dir === 'down' ? 'bka-wire-down' : ''}>
                                            {m.delta}
                                        </span>
                                    </span>
                                ))}
                            </div>

                            {/* Asymmetric Broadsheet Grid — ZERO cards, ZERO drop shadows */}
                            <div className="bka-broadsheet">
                                {/* Lead Column: Interactive Acre Survey Plot Map */}
                                <div className="bka-col-lead">
                                    <div className="bka-kicker">§ 01 — PATWARI PARCEL SURVEY (TAP A PLOT)</div>
                                    <h2 className="bka-h2">Standing Crop Acreage</h2>

                                    <div className="bka-map-frame">
                                        <svg viewBox="0 0 420 132" width="100%" style={{ display: 'block' }} role="img" aria-label="Interactive farm plot map">
                                            <defs>
                                                <pattern id="furrowWheat" width="10" height="10" patternUnits="userSpaceOnUse">
                                                    <line x1="0" y1="5" x2="10" y2="5" stroke="#1b5e3a" strokeWidth="1" opacity="0.35" />
                                                </pattern>
                                                <pattern id="crossMustard" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                                    <line x1="0" y1="0" x2="0" y2="10" stroke="#c98b06" strokeWidth="1.2" opacity="0.45" />
                                                </pattern>
                                                <pattern id="dotsOnion" width="10" height="10" patternUnits="userSpaceOnUse">
                                                    <circle cx="5" cy="5" r="1.4" fill="#102242" opacity="0.32" />
                                                </pattern>
                                            </defs>
                                            {crops.slice(0, 3).map((plot, i) => {
                                                const xStart = i === 0 ? 0 : i === 1 ? 218 : 336;
                                                const width = i === 0 ? 212 : i === 1 ? 112 : 84;
                                                const isSel = selectedPlot === i;
                                                const fillId = i === 0 ? 'url(#furrowWheat)' : i === 1 ? 'url(#crossMustard)' : 'url(#dotsOnion)';
                                                return (
                                                    <g
                                                        key={plot.id}
                                                        onClick={() => setSelectedPlot(i)}
                                                        style={{ cursor: 'pointer' }}
                                                    >
                                                        <rect
                                                            x={xStart + 2}
                                                            y="4"
                                                            width={width - 4}
                                                            height="112"
                                                            fill={isSel ? '#fdf5df' : '#f9f7f2'}
                                                            stroke={isSel ? '#c23523' : '#102242'}
                                                            strokeWidth={isSel ? '2.5' : '1.3'}
                                                        />
                                                        <rect x={xStart + 2} y="4" width={width - 4} height="112" fill={fillId} />
                                                        <text x={xStart + 10} y="24" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" fill="#102242">
                                                            PLOT {String.fromCharCode(65 + i)} · {plot.acres} AC
                                                        </text>
                                                        <text x={xStart + 10} y="42" fontFamily="Fraunces, serif" fontSize="13" fontWeight="700" fill="#102242">
                                                            {plot.name.split(' ')[0]}
                                                        </text>
                                                        <text x={xStart + 10} y="104" fontFamily="IBM Plex Mono, monospace" fontSize="9" fill={plot.statusColor === 'yellow' || plot.statusColor === 'orange' ? '#c23523' : '#1b5e3a'} fontWeight="700">
                                                            D{plot.day}/{plot.total}
                                                        </text>
                                                    </g>
                                                );
                                            })}
                                            <text x="0" y="129" fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#102242" opacity="0.6">
                                                TOTAL {plotWidths.slice(0, crops.length).reduce((s, _, idx) => s + crops[idx].acres, 0).toFixed(1)} ACRES • NORTH ↑
                                            </text>
                                        </svg>
                                    </div>

                                    {/* Marginalia Plot Inspection Sheet */}
                                    <div className="bka-plot-inspector">
                                        <WoodblockStamp kind={/mustard/i.test(activePlot.name) ? 'mustard' : 'wheat'} />
                                        <div>
                                            <div className="bka-plot-title">
                                                <span className="bka-plot-name">{activePlot.name}</span>
                                                <span className={`bka-stamp ${activePlot.statusColor === 'green' ? 'ok' : ''}`}>
                                                    {activePlot.status}
                                                </span>
                                            </div>
                                            <div className="bka-mono" style={{ fontSize: '9.5px', color: '#4c515c', marginTop: '2px' }}>
                                                {activePlot.acres} ACRES · {activePlot.stage.toUpperCase()} · DAY {activePlot.day} OF {activePlot.total}
                                            </div>
                                            <div className="bka-ruler">
                                                <div className="bka-ruler-fill" style={{ width: `${Math.min(100, Math.round((activePlot.day / activePlot.total) * 100))}%` }} />
                                            </div>
                                            <div style={{ fontSize: '0.86rem', color: '#16181d', marginTop: '4px' }}>
                                                <strong>Next entry:</strong> {activePlot.next}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column: Rabi Solar Cycle Dial & Wire Dispatches */}
                                <div className="bka-col-side">
                                    <div>
                                        <div className="bka-kicker">§ 02 — SEASON SUNDIAL</div>
                                        <svg viewBox="0 0 220 110" width="100%" style={{ maxWidth: '220px', display: 'block' }} aria-label="Rabi crop season dial">
                                            <path d="M20 96 A90 90 0 0 1 200 96" stroke="#102242" strokeWidth="1.5" fill="none" />
                                            <path d="M20 96 A90 90 0 0 1 118 7" stroke="#c98b06" strokeWidth="5" fill="none" />
                                            <line x1="110" y1="96" x2="118" y2="12" stroke="#c23523" strokeWidth="2" />
                                            <circle cx="110" cy="96" r="4" fill="#102242" />
                                            <text x="12" y="108" fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#102242">SOW</text>
                                            <text x="98" y="20" fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#c23523" fontWeight="700">NOW</text>
                                            <text x="172" y="108" fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#102242">MANDI</text>
                                        </svg>
                                    </div>

                                    <div>
                                        <div className="bka-kicker">§ 03 — URGENT DISPATCHES</div>
                                        {alerts.map((al) => (
                                            <div className="bka-dispatch" key={al.id}>
                                                <WoodblockStamp kind={al.kind} />
                                                <div>
                                                    <div className="bka-dispatch-head">{al.title}</div>
                                                    <div className="bka-dispatch-body">{al.desc}</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Ruled Bahi-Khata Ledger Table (NO wallet card!) */}
                            <div className="bka-ledger-wrap">
                                <div className="bka-ledger-head">
                                    <div>
                                        <div className="bka-kicker">§ 04 — BAHI-KHATA ROZNAMA</div>
                                        <h3 className="bka-serif" style={{ margin: 0, fontSize: '1.2rem', color: '#102242' }}>Cash Account Ledger</h3>
                                    </div>
                                    <span className="bka-mono" style={{ fontSize: '9.5px', color: '#102242' }}>
                                        FY 2026–27 · INR (₹)
                                    </span>
                                </div>
                                <table className="bka-table">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Particular</th>
                                            <th>Head</th>
                                            <th className="num">Debit (₹)</th>
                                            <th className="num">Credit (₹)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ledgerRows.map((row, idx) => (
                                            <tr key={idx}>
                                                <td>{row.date}</td>
                                                <td>{row.item}</td>
                                                <td>{row.cat}</td>
                                                <td className="num bka-debit">{row.debit ? row.debit.toLocaleString('en-IN') : '—'}</td>
                                                <td className="num bka-credit">{row.credit ? row.credit.toLocaleString('en-IN') : '—'}</td>
                                            </tr>
                                        ))}
                                        <tr className="total">
                                            <td colSpan="3">NET CLOSING BALANCE</td>
                                            <td colSpan="2" className="num">
                                                {netNum >= 0 ? '' : '−'}₹{Math.abs(netNum).toLocaleString('en-IN')}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div className="bka-footer-note">
                                <span>ZERO DROP SHADOWS · ZERO ROUNDED CARDS · 1PX INK RULES</span>
                                <span>VOICE DESK: “बोलकर खाता लिखें”</span>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};

export default DesignPrototype;
