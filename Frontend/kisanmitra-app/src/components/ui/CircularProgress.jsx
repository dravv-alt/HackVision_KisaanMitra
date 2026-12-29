import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * CircularProgress — inspired by Magic UI AnimatedCircularProgressBar.
 * Smooth animated SVG progress ring customized to Neem / Marigold / Terracotta.
 */
const CircularProgress = ({
  value = 0,
  max = 100,
  size = 56,
  strokeWidth = 5,
  color = 'var(--km-neem-700)',
  trackColor = 'var(--km-surface-muted)',
  label,
  sublabel,
}) => {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (Number(value || 0) / safeMax) * 100));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        textAlign: 'center',
      }}>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: size >= 64 ? '0.95rem' : '0.72rem', color: 'var(--km-ink)' }}>
          {label !== undefined ? label : `${Math.round(pct)}%`}
        </span>
        {sublabel && (
          <span style={{ fontSize: '0.58rem', color: 'var(--km-ink-muted)', fontWeight: 600, marginTop: '2px' }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export default CircularProgress;
