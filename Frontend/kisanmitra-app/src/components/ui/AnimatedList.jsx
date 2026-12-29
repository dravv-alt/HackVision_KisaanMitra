import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * AnimatedList — inspired by Magic UI.
 * Smooth spring-staggered feed container for alerts, transactions, and inventory logs.
 */
const AnimatedList = ({ children, gap = '10px', style = {} }) => {
  const items = React.Children.toArray(children);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>
      {items.map((child, idx) => (
        <motion.div
          key={child.key ?? idx}
          initial={{ opacity: 0, y: 10, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.28,
            delay: Math.min(idx * 0.045, 0.35),
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
};

export default AnimatedList;
