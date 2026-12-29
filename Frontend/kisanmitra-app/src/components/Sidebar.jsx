import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import DockGlyph from './krishi/DockGlyph';
import { useLanguage } from '../context/LanguageContext';

const Sidebar = () => {
    const { t } = useLanguage();
    const location = useLocation();

    const menuItems = [
        { glyph: 'dashboard', labelKey: 'dashboard', subKey: 'navOverview', path: '/dashboard' },
        { glyph: 'farm', labelKey: 'farmManagement', subKey: 'navFields', path: '/farm-management' },
        { glyph: 'collaborative', labelKey: 'collaborative', subKey: 'navPool', path: '/collaborative' },
        { glyph: 'inventory', labelKey: 'inventory', subKey: 'navStore', path: '/inventory' },
        { glyph: 'finance', labelKey: 'financial', subKey: 'navLedger', path: '/finance' },
        { glyph: 'schemes', labelKey: 'govSchemes', subKey: 'navSubsidies', path: '/schemes' },
        { glyph: 'alerts', labelKey: 'alerts', subKey: 'navAlerts', path: '/alerts' },
    ];

    const isRouteActive = (itemPath) => {
        if (itemPath === '/dashboard') return location.pathname === '/dashboard';
        if (itemPath === '/farm-management') {
            return location.pathname.startsWith('/farm-management') || location.pathname === '/active-crops';
        }
        return location.pathname.startsWith(itemPath);
    };

    const handleOpenVoice = () => {
        window.dispatchEvent(new Event('kisanmitra:open-voice'));
    };

    return (
        <>
            {/* Desktop Viewport-Fixed Floating Hover-Expand Dock (>= 900px) */}
            <aside className="km-side-dock" aria-label="KisaanMitra Navigation Dock">
                <div>
                    <NavLink to="/dashboard" className="km-sd-brand">
                        <span className="km-sd-badge">K</span>
                        <span className="km-sd-brand-text">
                            {t('kisanMitra')}
                            <span className="km-sd-brand-sub">{t('brandSub')}</span>
                        </span>
                    </NavLink>

                    <nav className="km-sd-nav">
                        {menuItems.map((item) => {
                            const active = isRouteActive(item.path);
                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={`km-sd-item ${active ? 'active' : ''}`}
                                    title={t(item.labelKey)}
                                >
                                    {active && (
                                        <motion.span
                                            layoutId="kmDockActive"
                                            className="km-sd-active-bg"
                                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                        />
                                    )}
                                    <span className="km-sd-icon">
                                        <DockGlyph kind={item.glyph} />
                                    </span>
                                    <span className="km-sd-label">
                                        <span className="km-sd-label-main">{t(item.labelKey)}</span>
                                        <span className="km-sd-label-sub">{t(item.subKey)}</span>
                                    </span>
                                </NavLink>
                            );
                        })}
                    </nav>
                </div>

                <button
                    type="button"
                    className="km-sd-voice"
                    onClick={handleOpenVoice}
                    aria-label={t('askAssistant')}
                >
                    <span className="km-sd-wave" aria-hidden="true">
                        <span className="km-wave-bar" />
                        <span className="km-wave-bar" />
                        <span className="km-wave-bar" />
                    </span>
                    <span className="km-sd-voice-label">
                        <span className="km-sd-voice-title">{t('askAssistant')}</span>
                        <span className="km-sd-voice-sub">{t('tapToSpeak')}</span>
                    </span>
                </button>
            </aside>

            {/* Mobile Floating Bottom Voice Dock (< 900px) */}
            <nav className="km-bottom-dock" aria-label="KisaanMitra Mobile Dock">
                <NavLink to="/dashboard" className={`km-bd-link ${isRouteActive('/dashboard') ? 'active' : ''}`}>
                    {t('dockHome')}
                </NavLink>
                <NavLink to="/farm-management" className={`km-bd-link ${isRouteActive('/farm-management') ? 'active' : ''}`}>
                    {t('dockField')}
                </NavLink>
                <button
                    type="button"
                    className="km-bd-orb"
                    onClick={handleOpenVoice}
                    aria-label={t('askAssistant')}
                >
                    <span className="km-wave-bar" style={{ height: '7px' }} />
                    <span className="km-wave-bar" style={{ height: '13px' }} />
                    <span className="km-wave-bar" style={{ height: '7px' }} />
                    <span style={{ marginLeft: '3px' }}>{t('askShort')}</span>
                </button>
                <NavLink to="/finance" className={`km-bd-link ${isRouteActive('/finance') ? 'active' : ''}`}>
                    {t('dockKhata')}
                </NavLink>
                <NavLink to="/collaborative" className={`km-bd-link ${isRouteActive('/collaborative') ? 'active' : ''}`}>
                    {t('dockPool')}
                </NavLink>
            </nav>
        </>
    );
};

export default Sidebar;
