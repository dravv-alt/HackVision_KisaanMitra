import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Mic, ArrowUpRight } from 'lucide-react';
import DockGlyph from '../krishi/DockGlyph';

const ACTIONS = [
  { group: 'Quick Actions', id: 'voice', glyph: 'alerts', label: 'Ask KisaanMitra Voice Assistant', hint: 'बोलकर पूछें', action: 'voice', isVoice: true },
  { group: 'Quick Actions', id: 'doctor', glyph: 'farm', label: 'Scan Crop Leaf (Crop Doctor)', hint: 'पत्ती जांच', path: '/farm-management/farming' },
  { group: 'Quick Actions', id: 'mandi', glyph: 'finance', label: 'Compare Mandi Prices & Sell', hint: 'मंडी भाव', path: '/farm-management/post-harvest' },
  { group: 'Quick Actions', id: 'pool', glyph: 'collaborative', label: 'Create a Land Pool', hint: 'साझा खेती', path: '/collaborative/create-pool' },
  { group: 'Workspace', id: 'dashboard', glyph: 'dashboard', label: 'Dashboard', hint: 'डैशबोर्ड', path: '/dashboard' },
  { group: 'Workspace', id: 'crops', glyph: 'farm', label: 'Active Crops', hint: 'उभी पिके / खड़ी फसलें', path: '/active-crops' },
  { group: 'Workspace', id: 'planning', glyph: 'farm', label: 'Planning Stage (Pre-Seeding)', hint: 'बुआई योजना', path: '/farm-management/planning' },
  { group: 'Workspace', id: 'calendar', glyph: 'farm', label: 'Calendar & Tasks', hint: 'कैलेंडर', path: '/farm-management/calendar' },
  { group: 'Workspace', id: 'collab', glyph: 'collaborative', label: 'Collaborative Farming & Rentals', hint: 'किराया व समूह', path: '/collaborative' },
  { group: 'Workspace', id: 'inventory', glyph: 'inventory', label: 'Inventory & Stored Harvest', hint: 'भंडार', path: '/inventory' },
  { group: 'Workspace', id: 'finance', glyph: 'finance', label: 'Bahi-Khata Finance Ledger', hint: 'बही-खाता', path: '/finance' },
  { group: 'Workspace', id: 'schemes', glyph: 'schemes', label: 'Government Schemes & Subsidies', hint: 'सरकारी योजनाएं', path: '/schemes' },
  { group: 'Workspace', id: 'alerts', glyph: 'alerts', label: 'Priority Alerts', hint: 'चेतावनियां', path: '/alerts' },
];

const CommandPalette = ({ open, onOpenChange }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const handleSelect = (item) => {
    onOpenChange(false);
    if (item.action === 'voice') {
      window.dispatchEvent(new Event('kisanmitra:open-voice'));
      return;
    }
    if (item.path) navigate(item.path);
  };

  const groups = ['Quick Actions', 'Workspace'];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => onOpenChange(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 11, 8, 0.6)',
            backdropFilter: 'blur(8px)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            paddingTop: '12vh',
            paddingLeft: '16px',
            paddingRight: '16px',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              background: 'linear-gradient(180deg, #281f17 0%, #19130e 100%)',
              color: '#f3ece0',
              borderRadius: '22px',
              border: '1px solid rgba(245, 183, 38, 0.24)',
              boxShadow: 'inset 0 1px 0 rgba(255,230,185,0.16), 0 28px 68px rgba(0, 0, 0, 0.52)',
              overflow: 'hidden',
            }}
          >
            <Command label="KisaanMitra quick command">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderBottom: '1px solid rgba(243,236,224,0.14)' }}>
                <Search size={18} color="rgba(243,236,224,0.55)" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to a tool, crop, mandi, or ask in Hindi..."
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    boxShadow: 'none',
                    fontSize: '0.96rem',
                    fontFamily: 'var(--font-family)',
                    background: 'transparent',
                    color: '#f7f1e6',
                  }}
                />
                <kbd className="km-num" style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  padding: '3px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(243,236,224,0.1)',
                  color: 'rgba(243,236,224,0.65)',
                }}>
                  ESC
                </kbd>
              </div>

              <Command.List style={{ maxHeight: '360px', overflowY: 'auto', padding: '8px' }}>
                <Command.Empty style={{ padding: '24px', textAlign: 'center', color: 'rgba(243,236,224,0.6)', fontSize: '0.9rem' }}>
                  No matching tool or page found.
                </Command.Empty>

                {groups.map((group) => (
                  <Command.Group key={group} heading={group} style={{ padding: '4px 0' }}>
                    {ACTIONS.filter((a) => a.group === group).map((item) => (
                      <Command.Item
                        key={item.id}
                        value={`${item.label} ${item.hint}`}
                        onSelect={() => handleSelect(item)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          color: '#f3ece0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ color: item.isVoice ? '#f5b726' : 'rgba(243,236,224,0.7)', display: 'flex' }}>
                            {item.isVoice ? <Mic size={17} /> : <DockGlyph kind={item.glyph} />}
                          </span>
                          <span style={{ fontWeight: 600 }}>{item.label}</span>
                        </div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'rgba(243,236,224,0.52)' }}>
                          {item.hint}
                          <ArrowUpRight size={13} />
                        </span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
