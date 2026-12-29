import React from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';

const ConfirmSheet = ({ open, title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', onConfirm, onClose, busy = false }) => (
    <AnimatePresence>
        {open && (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="km-sheet-backdrop"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 12, scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="km-sheet"
                    onClick={(e) => e.stopPropagation()}
                >
                    <h3 style={{ margin: '0 0 6px 0', fontSize: '1.22rem', fontWeight: 800, color: '#f7f1e6' }}>{title}</h3>
                    <p style={{ margin: '0 0 20px 0', fontSize: '0.9rem', lineHeight: 1.5, color: 'rgba(243,236,224,0.78)' }}>{body}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <button type="button" className="km-btn-brass" disabled={busy} onClick={onConfirm}>
                            {busy ? '...' : confirmLabel}
                        </button>
                        <button type="button" className="km-btn-ghost-loam" disabled={busy} onClick={onClose}>
                            {cancelLabel}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        )}
    </AnimatePresence>
);

export default ConfirmSheet;
