import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

const WeatherHorizon = ({ weather, mode = 'clear', verdictLabel, rainLabel, weatherFallback }) => {
    const temp = weather?.temp !== null && weather?.temp !== undefined ? Math.round(Number(weather.temp)) : null;
    const rain = weather?.chance_of_rain !== null && weather?.chance_of_rain !== undefined ? Number(weather.chance_of_rain) : null;
    const cond = weather?.condition || weatherFallback || 'Weather';
    const filledDots = rain !== null ? Math.max(0, Math.min(6, Math.round((rain / 100) * 6))) : 0;

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                gap: '14px',
                padding: '4px 0 4px 20px',
                borderLeft: '1px solid rgba(27,21,16,0.14)',
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div>
                    <div className="km-num" style={{ fontSize: '3.2rem', fontWeight: 700, lineHeight: 0.88, letterSpacing: '-0.05em' }}>
                        {temp !== null ? `${temp}°` : '—'}
                    </div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, marginTop: '7px' }}>{cond}</div>
                    <div style={{ fontSize: '0.76rem', color: 'rgba(27,21,16,0.62)', marginTop: '2px' }}>
                        {rain !== null ? (
                            <>
                                <span className="km-num" style={{ fontSize: '0.72rem' }}>{rain}%</span> {rainLabel}
                            </>
                        ) : (
                            '—'
                        )}
                    </div>
                </div>

                {verdictLabel && (
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 11px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background:
                                mode === 'monsoon' ? 'rgba(200,67,27,0.16)'
                                    : mode === 'heatwave' ? 'rgba(217,145,0,0.22)'
                                        : 'rgba(47,111,62,0.14)',
                            color:
                                mode === 'monsoon' ? '#a63210'
                                    : mode === 'heatwave' ? '#7c4d00'
                                        : '#1d4e29',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }} />
                        {verdictLabel}
                    </span>
                )}
            </div>

            {rain !== null && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'rgba(27,21,16,0.62)', minWidth: '58px' }}>
                        {rainLabel}
                    </span>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }} aria-hidden="true">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <span
                                key={i}
                                style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    background:
                                        i < filledDots
                                            ? mode === 'monsoon' ? '#0c5f8a' : mode === 'heatwave' ? '#c8431b' : '#1b1510'
                                            : 'rgba(27,21,16,0.14)',
                                }}
                            />
                        ))}
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid rgba(27,21,16,0.12)' }}>
                <svg width="118" height="26" viewBox="0 0 118 26" fill="none" aria-hidden="true">
                    <path d="M6 22 Q59 -8 112 22" stroke="rgba(27,21,16,0.22)" strokeWidth="1.3" strokeDasharray="3 3" />
                    <motion.circle
                        animate={{
                            cx: mode === 'monsoon' ? 42 : mode === 'heatwave' ? 68 : 82,
                            cy: mode === 'monsoon' ? 11 : mode === 'heatwave' ? 7 : 10,
                        }}
                        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                        r="4.8"
                        fill={mode === 'monsoon' ? '#64748b' : mode === 'heatwave' ? '#c8431b' : '#e59c0b'}
                        stroke="#1b1510"
                        strokeWidth="1.3"
                    />
                </svg>
                <span className="km-num" style={{ fontSize: '0.68rem', opacity: 0.62 }}>
                    {weather?.location?.district || weather?.location?.village || '—'}
                </span>
            </div>
        </div>
    );
};

export default WeatherHorizon;
