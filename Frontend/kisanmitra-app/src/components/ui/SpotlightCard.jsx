import React, { useRef, useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * SpotlightCard — inspired by Aceternity UI / React Bits.
 * Tracks cursor position to cast a soft radial glow across the card surface
 * without any hard colored side/top stripe borders.
 */
const SpotlightCard = ({
  children,
  className = '',
  style = {},
  spotlightColor = 'rgba(45, 106, 79, 0.08)',
  onClick,
  padding = '22px',
  borderRadius = '20px',
}) => {
  const cardRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      whileHover={onClick ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--km-border)',
        borderRadius,
        padding,
        boxShadow: '0 1px 2px rgba(24, 34, 28, 0.03), 0 8px 24px rgba(27, 67, 50, 0.04)',
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          inset: 0,
          opacity,
          transition: 'opacity 0.35s ease',
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 65%)`,
          zIndex: 0,
        }}
      />
      <div style={{ position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </motion.div>
  );
};

export default SpotlightCard;
