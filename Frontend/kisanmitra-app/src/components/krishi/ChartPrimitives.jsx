import React from 'react';
import { formatFullINR } from '../../utils/formatters';

export const KmChartGradients = () => (
    <defs>
        <linearGradient id="kmGradLeaf" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7ed957" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2f6f3e" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="kmGradClay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff7a52" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#a63210" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="kmGradBrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#b87800" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="kmGradBrassH" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b87800" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#f5b726" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="kmGradLeafH" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2f6f3e" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#7ed957" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id="kmGradClayH" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#a63210" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ff7a52" stopOpacity="0.96" />
        </linearGradient>
    </defs>
);

export const KmChartTooltip = ({ active, payload, label, valueFormatter = formatFullINR }) => {
    if (!active || !payload || payload.length === 0) return null;

    return (
        <div
            style={{
                background: 'linear-gradient(180deg, rgba(36, 28, 21, 0.96) 0%, rgba(20, 15, 11, 0.98) 100%)',
                border: '1px solid rgba(245, 183, 38, 0.36)',
                borderRadius: '12px',
                padding: '10px 13px',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                color: '#f7f1e6',
                minWidth: '148px',
            }}
        >
            {label && (
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#f5b726', marginBottom: '6px', borderBottom: '1px dashed rgba(243,236,224,0.16)', paddingBottom: '4px' }}>
                    {label}
                </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {payload.map((entry, idx) => (
                    <div key={entry.dataKey || entry.name || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', fontSize: '0.78rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'rgba(243,236,224,0.78)' }}>
                            <span style={{ width: '7px', height: '7px', borderRadius: '999px', background: entry.color || entry.payload?.swatch || '#f5b726' }} />
                            {entry.name}
                        </span>
                        <span className="km-num" style={{ fontWeight: 700, color: '#f7f1e6' }}>
                            {valueFormatter(entry.value)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};
