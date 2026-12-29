import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Sprout,
  Users,
  Package,
  IndianRupee,
  Landmark,
  Bell,
  X,
  Mic,
  Wheat
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import '../styles/layout.css';

const Sidebar = ({ isOpen, onClose }) => {
  const { t } = useLanguage();

  const menuItems = [
    { icon: LayoutDashboard, labelKey: 'dashboard', path: '/dashboard' },
    { icon: Sprout, labelKey: 'farmManagement', path: '/farm-management' },
    { icon: Users, labelKey: 'collaborative', path: '/collaborative' },
    { icon: Package, labelKey: 'inventory', path: '/inventory' },
    { icon: IndianRupee, labelKey: 'financial', path: '/finance' },
    { icon: Landmark, labelKey: 'govSchemes', path: '/schemes' },
    { icon: Bell, labelKey: 'alerts', path: '/alerts' },
  ];

  const handleOpenVoice = () => {
    onClose();
    window.dispatchEvent(new Event('kisanmitra:open-voice'));
  };

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-mark">
              <Wheat size={20} strokeWidth={2.3} />
            </div>
            <div>
              <h2 className="app-title">{t('kisanMitra')}</h2>
              <span className="app-tagline">किसान का डिजिटल साथी</span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close Menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-label">Workspace</div>
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <item.icon size={20} className="nav-icon" strokeWidth={2.1} />
              <span className="nav-label">{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-voice-card" onClick={handleOpenVoice}>
            <div className="sidebar-voice-icon">
              <Mic size={18} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                {t('voiceAssistant') || 'Voice Assistant'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.68)' }}>
                बोलकर पूछें • Tap to speak
              </div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
