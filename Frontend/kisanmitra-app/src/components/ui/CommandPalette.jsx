import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Sprout,
  Camera,
  TrendingUp,
  Tractor,
  Package,
  IndianRupee,
  Landmark,
  Bell,
  CalendarClock,
  Mic,
  Search,
  Users,
} from 'lucide-react';

const ACTIONS = [
  { group: 'Quick Actions', id: 'voice', label: 'Ask KisanMitra Voice Assistant', hint: 'बोलकर पूछें', icon: Mic, action: 'voice' },
  { group: 'Quick Actions', id: 'doctor', label: 'Scan Crop Leaf (Crop Doctor)', hint: 'रोग जांच', icon: Camera, path: '/farm-management/farming' },
  { group: 'Quick Actions', id: 'mandi', label: 'Compare Mandi Prices & Sell', hint: 'मंडी भाव', icon: TrendingUp, path: '/farm-management/post-harvest' },
  { group: 'Quick Actions', id: 'pool', label: 'Create a Land Pool', hint: 'सामूहिक खेती', icon: Users, path: '/collaborative/create-pool' },
  { group: 'Workspace', id: 'dashboard', label: 'Dashboard', hint: 'डैशबोर्ड', icon: LayoutDashboard, path: '/dashboard' },
  { group: 'Workspace', id: 'crops', label: 'Active Crops', hint: 'सक्रिय फसलें', icon: Sprout, path: '/active-crops' },
  { group: 'Workspace', id: 'planning', label: 'Planning Stage (Pre-Seeding)', hint: 'बुआई योजना', icon: Sprout, path: '/farm-management/planning' },
  { group: 'Workspace', id: 'calendar', label: 'Calendar & Tasks', hint: 'कैलेंडर', icon: CalendarClock, path: '/farm-management/calendar' },
  { group: 'Workspace', id: 'collab', label: 'Collaborative Farming & Rentals', hint: 'किराया व समूह', icon: Tractor, path: '/collaborative' },
  { group: 'Workspace', id: 'inventory', label: 'Inventory & Stored Harvest', hint: 'भंडार', icon: Package, path: '/inventory' },
  { group: 'Workspace', id: 'finance', label: 'Finance & Profit Ledger', hint: 'हिसाब-किताब', icon: IndianRupee, path: '/finance' },
  { group: 'Workspace', id: 'schemes', label: 'Government Schemes & Subsidies', hint: 'सरकारी योजनाएं', icon: Landmark, path: '/schemes' },
  { group: 'Workspace', id: 'alerts', label: 'Priority Alerts', hint: 'अलर्ट', icon: Bell, path: '/alerts' },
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
            backgroundColor: 'rgba(19, 42, 32, 0.45)',
            backdropFilter: 'blur(4px)',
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
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid var(--km-border)',
              boxShadow: '0 24px 64px rgba(19, 42, 32, 0.25)',
              overflow: 'hidden',
            }}
          >
            <Command label="KisanMitra quick command">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderBottom: '1px solid var(--km-border)' }}>
                <Search size={18} color="var(--km-ink-muted)" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to a tool, crop, mandi, or ask in Hindi..."
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    fontSize: '0.96rem',
                    fontFamily: 'var(--font-family)',
                    background: 'transparent',
                    color: 'var(--km-ink)',
                  }}
                />
                <kbd style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '3px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--km-surface-muted)',
                  color: 'var(--km-ink-muted)',
                }}>
                  ESC
                </kbd>
              </div>

              <Command.List style={{ maxHeight: '360px', overflowY: 'auto', padding: '8px' }}>
                <Command.Empty style={{ padding: '24px', textAlign: 'center', color: 'var(--km-ink-muted)', fontSize: '0.9rem' }}>
                  No matching tool or page found.
                </Command.Empty>

                {groups.map((group) => (
                  <Command.Group
                    key={group}
                    heading={group}
                    style={{ padding: '4px 0' }}
                  >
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
                          borderRadius: '11px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          color: 'var(--km-ink)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '9px',
                            backgroundColor: item.group === 'Quick Actions' ? 'var(--km-neem-100)' : 'var(--km-surface-muted)',
                            color: item.group === 'Quick Actions' ? 'var(--km-neem-800)' : 'var(--km-ink-secondary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            {React.createElement(item.icon, { size: 16 })}
                          </div>
                          <span style={{ fontWeight: 600 }}>{item.label}</span>
                        </div>
                        <span style={{ fontSize: '0.76rem', color: 'var(--km-ink-muted)', fontWeight: 500 }}>
                          {item.hint}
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
