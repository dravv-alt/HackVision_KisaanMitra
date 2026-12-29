import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

const AXES = [
    { key: 'score', label: 'Match' },
    { key: 'profit', label: 'Profit' },
    { key: 'water', label: 'Water Fit' },
    { key: 'speed', label: 'Cycle' },
    { key: 'risk', label: 'Resilience' },
];

const scoreCard = (card) => {
    if (!card) return [0, 0, 0, 0, 0];
    const base = Math.min(100, Math.max(20, Number(card.score || 78)));
    const profitStr = String(card.profit_level || 'high').toLowerCase();
    const profit = profitStr.includes('high') ? 92 : profitStr.includes('med') ? 68 : 48;
    const waterStr = String(card.crop_requirements?.water_need || card.water_requirement || 'moderate').toLowerCase();
    const water = waterStr.includes('low') ? 90 : waterStr.includes('high') ? 56 : 74;
    const days = Number(card.crop_requirements?.duration_days || 110);
    const speed = days <= 90 ? 92 : days <= 120 ? 74 : 54;
    const riskCount = Array.isArray(card.risks) ? card.risks.length : 1;
    const risk = Math.max(45, 94 - riskCount * 12);
    return [base, profit, water, speed, risk];
};

const pt = (cx, cy, r, idx, total) => {
    const angle = (Math.PI * 2 * idx) / total - Math.PI / 2;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
};

const toPoly = (vals, cx, cy, maxR) =>
    vals.map((v, i) => pt(cx, cy, (v / 100) * maxR, i, vals.length).join(',')).join(' ');

const CropSuitabilityRadar = ({ topCard, compareCard, topLabel, compareLabel }) => {
    const cx = 128;
    const cy = 112;
    const maxR = 76;
    const topVals = scoreCard(topCard);
    const cmpVals = compareCard && compareCard !== topCard ? scoreCard(compareCard) : null;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <svg viewBox="0 0 256 226" width="100%" style={{ maxWidth: '280px', display: 'block' }} role="img" aria-label="Crop suitability radar">
                {/* Concentric rings */}
                {[0.33, 0.66, 1].map((f) => (
                    <polygon
                        key={f}
                        points={toPoly(AXES.map(() => f * 100), cx, cy, maxR)}
                        fill="none"
                        stroke="rgba(243,236,224,0.14)"
                        strokeDasharray={f === 1 ? undefined : '3 3'}
                        strokeWidth="1"
                    />
                ))}

                {/* Axis spokes + labels */}
                {AXES.map((ax, i) => {
                    const [x, y] = pt(cx, cy, maxR, i, AXES.length);
                    const [lx, ly] = pt(cx, cy, maxR + 21, i, AXES.length);
                    return (
                        <g key={ax.key}>
                            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(243,236,224,0.14)" strokeWidth="1" />
                            <text
                                x={lx}
                                y={ly + 3}
                                textAnchor="middle"
                                fontFamily="Bricolage Grotesque, Mukta, sans-serif"
                                fontSize="9.8"
                                fontWeight="600"
                                fill="rgba(243,236,224,0.72)"
                            >
                                {ax.label}
                            </text>
                        </g>
                    );
                })}

                {/* Top Match polygon (brass) */}
                <motion.polygon
                    animate={{ points: toPoly(topVals, cx, cy, maxR) }}
                    transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                    fill="rgba(245, 183, 38, 0.22)"
                    stroke="#f5b726"
                    strokeWidth="2"
                />

                {/* Compared crop polygon (leaf) */}
                {cmpVals && (
                    <motion.polygon
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, points: toPoly(cmpVals, cx, cy, maxR) }}
                        transition={{ type: 'spring', stiffness: 160, damping: 22 }}
                        fill="rgba(140, 224, 99, 0.14)"
                        stroke="#8ce063"
                        strokeWidth="1.8"
                        strokeDasharray="4 2"
                    />
                )}
            </svg>

            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center', fontSize: '0.76rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#f5b726', fontWeight: 700 }}>
                    <span style={{ width: '9px', height: '3px', borderRadius: '999px', background: '#f5b726' }} />
                    {topLabel}
                </span>
                {cmpVals && compareLabel && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#8ce063', fontWeight: 700 }}>
                        <span style={{ width: '9px', height: '3px', borderRadius: '999px', background: '#8ce063' }} />
                        {compareLabel}
                    </span>
                )}
            </div>
        </div>
    );
};

export default CropSuitabilityRadar;
