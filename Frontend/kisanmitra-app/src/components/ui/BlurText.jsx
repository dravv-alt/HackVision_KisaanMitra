import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * BlurText — inspired by React Bits.
 * Staggered word-by-word blur-to-sharp entrance animation for hero headlines.
 */
const BlurText = ({ text = '', className = '', style = {}, delay = 0 }) => {
  const words = String(text).split(' ');

  return (
    <span className={className} style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.26em', ...style }}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={{ opacity: 0, filter: 'blur(8px)', y: 10 }}
          animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{
            duration: 0.45,
            delay: delay + index * 0.06,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ display: 'inline-block' }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

export default BlurText;
