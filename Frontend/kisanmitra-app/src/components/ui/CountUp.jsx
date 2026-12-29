import React, { useEffect, useState } from 'react';
import { animate } from 'framer-motion';

/**
 * CountUp — inspired by React Bits.
 * Smooth spring-eased numeric counter for dashboard KPIs & currency totals.
 */
const CountUp = ({ to = 0, from = 0, duration = 0.9, prefix = '', suffix = '', locale = 'en-IN' }) => {
  const target = Number(to);
  const isNumeric = Number.isFinite(target);
  const [display, setDisplay] = useState(isNumeric ? from : to);

  useEffect(() => {
    if (!isNumeric) {
      return undefined;
    }
    const controls = animate(from, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [from, target, duration, isNumeric]);

  if (!isNumeric) {
    return <span>{prefix}{to}{suffix}</span>;
  }

  return (
    <span>
      {prefix}
      {Number(display).toLocaleString(locale)}
      {suffix}
    </span>
  );
};

export default CountUp;
