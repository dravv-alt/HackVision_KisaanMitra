import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * BorderBeam — inspired by Magic UI.
 * Subtle sweeping conic highlight border reserved for #1 Recommended / Best Choice cards.
 */
const BorderBeam = ({
  children,
  radius = 20,
  colorFrom = '#2D6A4F',
  colorTo = '#D97706',
  duration = 6,
  style = {},
}) => {
  return (
    <div
      style={{
        position: 'relative',
        borderRadius: radius,
        padding: '1.5px',
        overflow: 'hidden',
        background: 'var(--km-border)',
        ...style,
      }}
    >
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration, ease: 'linear' }}
        style={{
          position: 'absolute',
          inset: '-60%',
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 220deg, ${colorFrom} 280deg, ${colorTo} 330deg, transparent 360deg)`,
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          borderRadius: radius - 1.5,
          backgroundColor: '#FFFFFF',
          height: '100%',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default BorderBeam;
