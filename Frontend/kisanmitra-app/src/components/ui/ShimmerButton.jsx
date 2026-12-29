import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * ShimmerButton — inspired by Magic UI / React Bits.
 * Subtle moving highlight sheen over a crisp button surface.
 */
const ShimmerButton = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  style = {},
  disabled = false,
}) => {
  const isPrimary = variant === 'primary';
  const isAccent = variant === 'accent';

  const bg = isAccent
    ? 'linear-gradient(135deg, #E89611 0%, #B45309 100%)'
    : isPrimary
      ? 'linear-gradient(135deg, #2D6A4F 0%, #1B4332 100%)'
      : 'rgba(255, 255, 255, 0.14)';

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={disabled ? undefined : { y: -1, scale: 1.01 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        padding: '10px 18px',
        borderRadius: '12px',
        background: bg,
        color: '#FFFFFF',
        border: variant === 'glass' ? '1px solid rgba(255,255,255,0.24)' : 'none',
        fontFamily: 'var(--font-display)',
        fontSize: '0.88rem',
        fontWeight: 700,
        boxShadow: variant === 'glass' ? 'none' : '0 4px 14px rgba(27, 67, 50, 0.22)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.65 : 1,
        ...style,
      }}
    >
      {children}
    </motion.button>
  );
};

export default ShimmerButton;
