import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { formatCompactINR } from '../../utils/formatters';

const BahiCashWaterfall = ({ income = 0, expense = 0, categories = [], incomeLabel, expenseLabel, netLabel }) => {
    const topCats = categories
        .filter((c) => Number(c.value) > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 3);
    const topSum = topCats.reduce((s, c) => s + Number(c.value), 0);
    const otherExpense = Math.max(0, Number(expense) - topSum);

    const steps = [];
    let running = Number(income) || 0;
    steps.push({ label: incomeLabel, start: 0, end: running, value: running, kind: 'in' });

    if (topCats.length > 0) {
        topCats.forEach((cat) => {
            const val = Number(cat.value);
            const next = running - val;
            steps.push({ label: String(cat.name).slice(0, 10), start: next, end: running, value: -val, kind: 'out' });
            running = next;
        });
        if (otherExpense > 0) {
            const next = running - otherExpense;
            steps.push({ label: 'Other', start: next, end: running, value: -otherExpense, kind: 'out' });
            running = next;
        }
    } else if (expense > 0) {
        const next = running - Number(expense);
        steps.push({ label: expenseLabel, start: next, end: running, value: -Number(expense), kind: 'out' });
        running = next;
    }

    steps.push({ label: netLabel, start: 0, end: running, value: running, kind: 'net' });

    const maxVal = Math.max(1, ...steps.map((s) => Math.max(Math.abs(s.start), Math.abs(s.end))));
    const minVal = Math.min(0, ...steps.map((s) => Math.min(s.start, s.end)));
    const span = Math.max(1, maxVal - minVal);

    const W = 520;
    const H = 200;
    const padTop = 26;
    const padBot = 36;
    const plotH = H - padTop - padBot;
    const colW = W / steps.length;
    const barW = Math.min(54, colW * 0.56);

    const yOf = (val) => padTop + ((maxVal - val) / span) * plotH;
    const zeroY = yOf(0);

    return (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Cash flow waterfall" style={{ display: 'block', overflow: 'visible' }}>
            {/* Baseline */}
            <line x1={0} y1={zeroY} x2={W} y2={zeroY} stroke="rgba(243,236,224,0.28)" strokeWidth="1" />

            {steps.map((s, idx) => {
                const cx = idx * colW + colW / 2;
                const x = cx - barW / 2;
                const y1 = yOf(Math.max(s.start, s.end));
                const y2 = yOf(Math.min(s.start, s.end));
                const h = Math.max(4, y2 - y1);
                const fill = s.kind === 'in'
                    ? '#4e9a3f'
                    : s.kind === 'net'
                        ? (s.value >= 0 ? '#f5b726' : '#c8431b')
                        : '#c8431b';
                const textColor = s.kind === 'net' && s.value >= 0 ? '#f5b726' : s.kind === 'out' ? '#ff9d7e' : '#f7f1e6';

                const next = steps[idx + 1];
                const connY = yOf(s.kind === 'in' || s.kind === 'net' ? s.end : s.start);

                return (
                    <g key={`${s.label}-${idx}`}>
                        {next && idx < steps.length - 1 && (
                            <line
                                x1={x + barW}
                                y1={connY}
                                x2={(idx + 1) * colW + colW / 2 - barW / 2}
                                y2={connY}
                                stroke="rgba(243,236,224,0.26)"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                            />
                        )}
                        <motion.rect
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                            x={x}
                            y={y1}
                            width={barW}
                            height={h}
                            rx="5"
                            fill={fill}
                            style={{ transformOrigin: `${cx}px ${s.kind === 'out' ? y1 : zeroY}px` }}
                        />
                        <text
                            x={cx}
                            y={y1 - 7}
                            textAnchor="middle"
                            fontFamily="Martian Mono, monospace"
                            fontSize="9.5"
                            fontWeight="700"
                            fill={textColor}
                        >
                            {s.kind === 'out' ? `−${formatCompactINR(Math.abs(s.value)).replace('−', '')}` : formatCompactINR(s.value)}
                        </text>
                        <text
                            x={cx}
                            y={H - 14}
                            textAnchor="middle"
                            fontFamily="Bricolage Grotesque, Mukta, sans-serif"
                            fontSize="10.5"
                            fontWeight="600"
                            fill="rgba(243,236,224,0.72)"
                        >
                            {s.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};

export default BahiCashWaterfall;
