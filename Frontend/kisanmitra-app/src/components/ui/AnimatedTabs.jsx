import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/**
 * AnimatedTabs — inspired by Aceternity UI.
 * Shared-element spring indicator pill tab bar powered by framer-motion layoutId.
 */
const AnimatedTabs = ({ tabs = [], activeTab, onChange, layoutId = 'km-active-tab', fullWidth = false }) => {
  return (
    <div
      role="tablist"
      style={{
        display: fullWidth ? 'grid' : 'inline-flex',
        gridTemplateColumns: fullWidth ? `repeat(${tabs.length}, minmax(0, 1fr))` : undefined,
        alignItems: 'center',
        gap: '4px',
        padding: '5px',
        borderRadius: '14px',
        backgroundColor: 'var(--km-surface-muted)',
        border: '1px solid var(--km-border)',
        overflowX: 'auto',
        maxWidth: '100%',
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '9px 16px',
              borderRadius: '10px',
              backgroundColor: 'transparent',
              color: isActive ? '#f5b726' : 'var(--km-ink-secondary)',
              fontFamily: 'var(--font-display)',
              fontSize: '0.84rem',
              fontWeight: isActive ? 700 : 600,
              whiteSpace: 'nowrap',
              zIndex: 1,
              border: 'none',
            }}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '10px',
                  background: '#1b1510',
                  boxShadow: '0 4px 12px rgba(27, 21, 16, 0.2)',
                  zIndex: -1,
                }}
              />
            )}
            {tab.icon && React.createElement(tab.icon, { size: 16 })}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default AnimatedTabs;
