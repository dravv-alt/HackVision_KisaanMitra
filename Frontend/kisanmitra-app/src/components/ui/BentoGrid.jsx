import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * BentoGrid & BentoItem — inspired by Aceternity UI.
 * Clean responsive architectural grid with gentle staggered reveal.
 */
export const BentoGrid = ({ children, minColWidth = '320px', gap = '22px', style = {} }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: `repeat(auto-fit, minmax(${minColWidth}, 1fr))`,
      gap,
      ...style,
    }}
  >
    {children}
  </div>
);

export const BentoItem = ({ children, index = 0, style = {} }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{
      duration: 0.36,
      delay: Math.min(index * 0.05, 0.3),
      ease: [0.22, 1, 0.36, 1],
    }}
    style={{ height: '100%', ...style }}
  >
    {children}
  </motion.div>
);
