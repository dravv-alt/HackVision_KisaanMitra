import React from 'react';

const STAGES = ['sowing', 'germination', 'vegetative', 'flowering', 'fruiting', 'ripening', 'harvest_ready'];

const polar = (cx, cy, r, deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const arcPath = (cx, cy, r, startDeg, endDeg) => {
    const s = polar(cx, cy, r, endDeg);
    const e = polar(cx, cy, r, startDeg);
    const large = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 0 ${e.x} ${e.y}`;
};

const SeasonLifecycleDial = ({ stageKey = 'vegetative', day = 45, totalDays = 120, tone = 'ok', size = 66 }) => {
    const activeIdx = Math.max(0, STAGES.indexOf(String(stageKey).toLowerCase()));
    const cx = 40;
    const cy = 40;
    const r = 31;
    const segSpan = 360 / STAGES.length;
    const gap = 8;

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 80 80"
            role="img"
            aria-label={`Day ${day} of ${totalDays}`}
            style={{ flexShrink: 0, display: 'block' }}
        >
            {STAGES.map((st, idx) => {
                const start = idx * segSpan + gap / 2;
                const end = (idx + 1) * segSpan - gap / 2;
                const isDone = idx < activeIdx;
                const isCurrent = idx === activeIdx;
                const strokeColor = isCurrent
                    ? (tone === 'warn' ? '#c8431b' : '#e59c0b')
                    : isDone
                        ? '#2f6f3e'
                        : 'rgba(27,21,16,0.14)';
                return (
                    <path
                        key={st}
                        d={arcPath(cx, cy, r, start, end)}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isCurrent ? 6.5 : 4.5}
                        strokeLinecap="round"
                    />
                );
            })}
            <text
                x={cx}
                y={cy - 1}
                textAnchor="middle"
                fontFamily="Martian Mono, monospace"
                fontSize="14"
                fontWeight="700"
                fill="#1b1510"
            >
                {day}
            </text>
            <text
                x={cx}
                y={cy + 11}
                textAnchor="middle"
                fontFamily="Martian Mono, monospace"
                fontSize="7.2"
                fill="rgba(27,21,16,0.52)"
            >
                /{totalDays}d
            </text>
        </svg>
    );
};

export default SeasonLifecycleDial;
