import React from 'react';

const CycleTicks = ({ value = 0, max = 100, tone = 'ok', ticks = 24, dark = false }) => {
    const safeMax = Math.max(1, Number(max) || 1);
    const filled = Math.max(1, Math.min(ticks, Math.round((Math.max(0, Number(value) || 0) / safeMax) * ticks)));
    const activeColor = tone === 'warn' ? '#c8431b' : tone === 'brass' ? '#e59c0b' : '#2f6f3e';
    const emptyColor = dark ? 'rgba(243, 236, 224, 0.16)' : 'rgba(27, 21, 16, 0.13)';

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                maxWidth: '280px',
            }}
            aria-hidden="true"
        >
            {Array.from({ length: ticks }).map((_, i) => {
                const isToday = i === filled - 1;
                const isFilled = i < filled;
                return (
                    <span
                        key={i}
                        style={{
                            flex: isToday ? '0 0 3px' : 1,
                            height: isToday ? '11px' : '5px',
                            borderRadius: '999px',
                            backgroundColor: isToday ? '#e59c0b' : isFilled ? activeColor : emptyColor,
                            transition: 'background-color 0.25s ease',
                        }}
                    />
                );
            })}
        </div>
    );
};

export default CycleTicks;
