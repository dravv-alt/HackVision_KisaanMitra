import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import VoiceAgent from './VoiceAgent';
import BackButton from './BackButton';
import CommandPalette from './ui/CommandPalette';
import { useLanguage } from '../context/LanguageContext';

const LANGUAGES = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिं' },
    { code: 'mr', label: 'मर' },
];

const Layout = () => {
    const [isCommandOpen, setIsCommandOpen] = useState(false);
    const [weatherMode, setWeatherMode] = useState('clear');
    const [shellMeta, setShellMeta] = useState('');
    const location = useLocation();
    const { t, language, changeLanguage } = useLanguage();

    useEffect(() => {
        const handleMeta = (event) => {
            if (event.detail?.mode) setWeatherMode(event.detail.mode);
            if (event.detail?.locationLabel !== undefined) setShellMeta(event.detail.locationLabel);
        };
        window.addEventListener('kisanmitra:shell-meta', handleMeta);
        return () => window.removeEventListener('kisanmitra:shell-meta', handleMeta);
    }, []);

    const getPageTitle = (pathname) => {
        switch (pathname) {
            case '/dashboard':
                return t('kisanMitra');
            case '/farm-management':
                return t('farmManagement');
            case '/farm-management/planning':
                return t('planningStage');
            case '/farm-management/farming':
                return t('farmingStage');
            case '/farm-management/post-harvest':
                return t('postHarvest');
            case '/farm-management/calendar':
                return t('farmingCalendar');
            case '/collaborative':
                return t('collaborative');
            case '/collaborative/create-pool':
                return t('collaborative');
            case '/inventory':
                return t('inventory');
            case '/finance':
                return t('financial');
            case '/schemes':
                return t('govSchemes');
            case '/alerts':
                return t('priorityAlerts');
            case '/active-crops':
                return t('activeCrops');
            default:
                return t('kisanMitra');
        }
    };

    const isFullBleed = [
        '/dashboard',
        '/farm-management',
        '/farm-management/planning',
        '/farm-management/farming',
        '/farm-management/post-harvest',
        '/active-crops',
        '/finance',
        '/schemes',
        '/inventory',
        '/collaborative',
    ].includes(location.pathname);
    const isDashboard = location.pathname === '/dashboard';
    const pageTitle = getPageTitle(location.pathname);

    return (
        <div className={`km-shell km-shell--${weatherMode}`}>
            <Sidebar />

            <header className="km-rail">
                <div className="km-rail-left">
                    {!isDashboard ? (
                        <BackButton
                            fallbackTo="/dashboard"
                            ariaLabel={t('goBack')}
                            className="km-back-btn"
                        />
                    ) : (
                        <span className="km-rail-mark">K</span>
                    )}
                    <span className="km-rail-title">{pageTitle}</span>
                    {shellMeta && (
                        <>
                            <span className="km-rail-sep">·</span>
                            <span className="km-rail-meta">{shellMeta}</span>
                        </>
                    )}
                </div>

                <div className="km-rail-right">
                    <span className="km-live-dot" title={t('liveFeed')} />

                    <button
                        type="button"
                        className="km-rail-cmd"
                        onClick={() => setIsCommandOpen(true)}
                        aria-label={t('quickJump')}
                    >
                        <Search size={14} />
                        <span className="km-rail-cmd-text">{t('quickJump')}</span>
                    </button>

                    <div className="km-lang-switch" role="group" aria-label="Language switcher">
                        {LANGUAGES.map((item) => (
                            <button
                                key={item.code}
                                type="button"
                                onClick={() => changeLanguage(item.code)}
                                className={`km-lang-btn ${language === item.code ? 'active' : ''}`}
                            >
                                {language === item.code && (
                                    <motion.span
                                        layoutId="kmLangPill"
                                        className="km-lang-pill"
                                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                                    />
                                )}
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            <main className="km-main">
                {isFullBleed ? <Outlet /> : <div className="km-page-pad"><Outlet /></div>}
            </main>

            <VoiceAgent showFab={false} />
            <CommandPalette open={isCommandOpen} onOpenChange={setIsCommandOpen} />
        </div>
    );
};

export default Layout;
