import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Mic, ArrowUpRight } from 'lucide-react';
import DockGlyph from '../krishi/DockGlyph';
import { useLanguage } from '../../context/LanguageContext';

const ACTION_DEFS = [
  { groupKey: 'cmdGroupQuick', id: 'voice', glyph: 'alerts', labelKey: 'cmdVoice', action: 'voice', isVoice: true },
  { groupKey: 'cmdGroupQuick', id: 'doctor', glyph: 'farm', labelKey: 'cmdDoctor', path: '/farm-management/farming' },
  { groupKey: 'cmdGroupQuick', id: 'mandi', glyph: 'finance', labelKey: 'cmdMandi', path: '/farm-management/post-harvest' },
  { groupKey: 'cmdGroupQuick', id: 'pool', glyph: 'collaborative', labelKey: 'cmdPool', path: '/collaborative/create-pool' },
  { groupKey: 'cmdGroupWorkspace', id: 'dashboard', glyph: 'dashboard', labelKey: 'dashboard', path: '/dashboard' },
  { groupKey: 'cmdGroupWorkspace', id: 'crops', glyph: 'farm', labelKey: 'cmdActiveCrops', path: '/active-crops' },
  { groupKey: 'cmdGroupWorkspace', id: 'planning', glyph: 'farm', labelKey: 'cmdPlanning', path: '/farm-management/planning' },
  { groupKey: 'cmdGroupWorkspace', id: 'calendar', glyph: 'farm', labelKey: 'cmdCalendar', path: '/farm-management/calendar' },
  { groupKey: 'cmdGroupWorkspace', id: 'collab', glyph: 'collaborative', labelKey: 'cmdCollab', path: '/collaborative' },
  { groupKey: 'cmdGroupWorkspace', id: 'inventory', glyph: 'inventory', labelKey: 'cmdInventory', path: '/inventory' },
  { groupKey: 'cmdGroupWorkspace', id: 'finance', glyph: 'finance', labelKey: 'cmdFinance', path: '/finance' },
  { groupKey: 'cmdGroupWorkspace', id: 'schemes', glyph: 'schemes', labelKey: 'cmdSchemes', path: '/schemes' },
  { groupKey: 'cmdGroupWorkspace', id: 'alerts', glyph: 'alerts', labelKey: 'cmdAlerts', path: '/alerts' },
];

const CommandPalette = ({ open, onOpenChange }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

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

  const groupKeys = ['cmdGroupQuick', 'cmdGroupWorkspace'];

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
                  placeholder={t('cmdPlaceholder')}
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
                  {t('cmdEmpty')}
                </Command.Empty>

                {groupKeys.map((gKey) => (
                  <Command.Group key={gKey} heading={t(gKey)} style={{ padding: '4px 0' }}>
                    {ACTION_DEFS.filter((a) => a.groupKey === gKey).map((item) => {
                      const label = t(item.labelKey);
                      return (
                        <Command.Item
                          key={item.id}
                          value={`${label} ${item.id}`}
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
                            <span style={{ fontWeight: 600 }}>{label}</span>
                          </div>
                          <ArrowUpRight size={14} color="rgba(243,236,224,0.48)" />
                        </Command.Item>
                      );
                    })}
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
