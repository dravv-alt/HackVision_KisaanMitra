import React from 'react';
import { cropHealthTone, localizeCrop, localizeStage } from '../../utils/formatters';
import { useLanguage } from '../../context/LanguageContext';

const buildPolygon = (idx, count) => {
    const totalW = 432;
    const gap = 8;
    const w = (totalW - gap * (count - 1)) / count;
    const x0 = idx * (w + gap);
    const x1 = x0 + w;
    const skewTopLeft = idx === 0 ? 6 : 0;
    const skewTopRight = idx === count - 1 ? 6 : 0;
    const yTL = 6 + (idx % 2 === 0 ? 5 : 0);
    const yTR = 6 + (idx % 2 === 0 ? 0 : 4);
    const yBL = 104 + (idx % 2 === 0 ? -2 : 2);
    const yBR = 104 + (idx % 2 === 0 ? 2 : -1);
    return {
        points: `${x0 + skewTopLeft},${yTL} ${x1 - skewTopRight},${yTR} ${x1 - 8},${yBR} ${x0 + 2},${yBL}`,
        tx: x0 + 14,
        ty: yTL + 22,
    };
};

const FieldParcelMap = ({ crops = [], selectedId, onSelect, label, hint, emptyText, healthyLabel, watchLabel }) => {
    const { language } = useLanguage();
    const visible = crops.slice(0, 4);

    if (visible.length === 0) {
        return (
            <div style={{
                padding: '22px 18px',
                borderRadius: '14px',
                border: '1px dashed rgba(27,21,16,0.28)',
                background: 'rgba(252,248,240,0.42)',
                color: 'rgba(27,21,16,0.72)',
                fontSize: '0.88rem',
            }}>
                {emptyText || 'No active crop plots recorded yet.'}
            </div>
        );
    }

    return (
        <div>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: 'rgba(27,21,16,0.72)',
                marginBottom: '6px',
            }}>
                <span>{label}</span>
                <span style={{ fontWeight: 500, opacity: 0.68 }}>{hint}</span>
            </div>
            <svg viewBox="0 0 432 114" width="100%" style={{ display: 'block' }} role="img" aria-label={label}>
                <defs>
                    <linearGradient id="kmSoilSlope" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#32271d" />
                        <stop offset="100%" stopColor="#201811" />
                    </linearGradient>
                    <linearGradient id="kmSoilSel" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#433222" />
                        <stop offset="100%" stopColor="#281d14" />
                    </linearGradient>
                    <pattern id="kmFurrow" width="11" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)">
                        <line x1="0" y1="4.5" x2="11" y2="4.5" stroke="#7ed957" strokeWidth="1" opacity="0.26" />
                    </pattern>
                    <pattern id="kmMustardHatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
                        <line x1="0" y1="0" x2="0" y2="9" stroke="#f5b726" strokeWidth="1.15" opacity="0.32" />
                    </pattern>
                    <pattern id="kmOnionDots" width="9" height="9" patternUnits="userSpaceOnUse">
                        <circle cx="4.5" cy="4.5" r="1.35" fill="#e5aeb6" opacity="0.4" />
                    </pattern>
                </defs>
                <path d="M6 12 L428 4 L424 109 L2 106 Z" fill="rgba(27,21,16,0.09)" />
                {visible.map((plot, idx) => {
                    const poly = buildPolygon(idx, visible.length);
                    const id = plot.id || plot.active_crop_id || idx;
                    const isSel = selectedId === id;
                    const tone = cropHealthTone(plot.status || plot.statusColor || plot.health_status);
                    const isWarn = tone === 'warn' || plot.statusColor === 'yellow' || plot.statusColor === 'orange';
                    const pat = idx % 3 === 0 ? 'url(#kmFurrow)' : idx % 3 === 1 ? 'url(#kmMustardHatch)' : 'url(#kmOnionDots)';
                    const rawName = localizeCrop(plot.name || plot.crop_name || 'Crop', language);
                    const shortName = rawName.split(' ')[0];
                    const subText = plot.status ? localizeStage(plot.status, language) : (plot.planted || '');
                    return (
                        <g key={id} onClick={() => onSelect && onSelect(id)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
                            <polygon
                                points={poly.points}
                                fill={isSel ? 'url(#kmSoilSel)' : 'url(#kmSoilSlope)'}
                                stroke={isWarn ? '#e05a2b' : isSel ? '#f5b726' : 'rgba(243,236,224,0.16)'}
                                strokeWidth={isSel ? '2.4' : '1'}
                                strokeLinejoin="round"
                            />
                            <polygon points={poly.points} fill={pat} strokeLinejoin="round" />
                            <text x={poly.tx} y={poly.ty} fontFamily="Martian Mono, monospace" fontSize="8" fontWeight="600" fill="#f5b726">
                                {plot.area_acres ? `${plot.area_acres} AC` : `PLOT ${String.fromCharCode(65 + idx)}`}
                            </text>
                            <text x={poly.tx} y={poly.ty + 21} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="15" fontWeight="800" fill="#f7f1e6">
                                {shortName}
                            </text>
                            {subText && (
                                <text x={poly.tx} y={poly.ty + 39} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="8.8" fill="rgba(243,236,224,0.7)">
                                    {subText.slice(0, 18)}
                                </text>
                            )}
                            <text x={poly.tx} y={poly.ty + 62} fontFamily="Bricolage Grotesque, Mukta, sans-serif" fontSize="8.8" fontWeight="700" fill={isWarn ? '#ff7a52' : '#8ce063'}>
                                ● {isWarn ? watchLabel : healthyLabel}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
};

export default FieldParcelMap;
