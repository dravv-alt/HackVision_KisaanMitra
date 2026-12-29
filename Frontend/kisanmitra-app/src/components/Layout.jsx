import React, { useState } from 'react';
import { Menu, Search } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import VoiceAgent from './VoiceAgent';
import BackButton from './BackButton';
import CommandPalette from './ui/CommandPalette';
import { useLanguage } from '../context/LanguageContext';
import '../styles/layout.css';

const LANGUAGES = [
    { code: 'en', label: 'EN' },
    { code: 'hi', label: 'हिं' },
    { code: 'mr', label: 'मर' },
];

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isCommandOpen, setIsCommandOpen] = useState(false);
    const location = useLocation();
    const { t, language, changeLanguage } = useLanguage();

    const getPageMeta = (pathname) => {
        switch (pathname) {
            case '/dashboard':
                return { title: t('dashboard'), subtitle: 'Farm overview, weather & mandi pulse' };
            case '/farm-management':
                return { title: t('farmManagement'), subtitle: 'Your complete crop lifecycle workspace' };
            case '/farm-management/planning':
                return { title: t('planningStage'), subtitle: 'Pre-seeding crop & soil advisory' };
            case '/farm-management/farming':
                return { title: t('farmingStage'), subtitle: 'Crop doctor, irrigation & input guidance' };
            case '/farm-management/post-harvest':
                return { title: t('postHarvest'), subtitle: 'Mandi selling strategy & residue options' };
            case '/farm-management/calendar':
                return { title: t('farmingCalendar'), subtitle: 'Scheduled farm tasks & reminders' };
            case '/collaborative':
                return { title: t('collaborative'), subtitle: 'Shared equipment & village land pools' };
            case '/collaborative/create-pool':
                return { title: 'Create Land Pool', subtitle: 'Start a collective farming group' };
            case '/inventory':
                return { title: t('inventory'), subtitle: 'Track seeds, inputs & stored harvest' };
            case '/finance':
                return { title: t('finance'), subtitle: 'Income, expenses & crop profitability' };
            case '/schemes':
                return { title: t('govSchemes'), subtitle: 'Central & state subsidies for farmers' };
            case '/alerts':
                return { title: t('priorityAlerts'), subtitle: 'Time-sensitive weather, pest & price alerts' };
            case '/active-crops':
                return { title: t('activeCrops'), subtitle: 'Monitor field progress & daily care' };
            default:
                return { title: t('kisanMitra'), subtitle: 'Smart Farming Companion' };
        }
    };

    const meta = getPageMeta(location.pathname);
    const showBack = location.pathname !== '/dashboard';

    return (
        <div className="app-container">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <div className="app-main-wrapper">
                <header className="main-header">
                    <div className="header-left">
                        <button
                            className="menu-btn mobile-menu-trigger"
                            onClick={() => setIsSidebarOpen(true)}
                            aria-label="Open Menu"
                        >
                            <Menu size={20} />
                        </button>
                        {showBack && (
                            <BackButton
                                fallbackTo="/dashboard"
                                ariaLabel="Go back"
                                className="menu-btn"
                            />
                        )}
                        <div className="header-title-group">
                            <h1 className="header-title">{meta.title}</h1>
                            <span className="header-subtitle">{meta.subtitle}</span>
                        </div>
                    </div>

                    <div className="header-right">
                        <button
                            type="button"
                            className="cmd-trigger-btn"
                            onClick={() => setIsCommandOpen(true)}
                            aria-label="Open quick search"
                        >
                            <Search size={15} />
                            <span className="cmd-trigger-text">Quick Jump...</span>
                            <kbd className="cmd-trigger-kbd">Ctrl K</kbd>
                        </button>

                        <div className="lang-switcher" role="group" aria-label="Language switcher">
                            {LANGUAGES.map((item) => (
                                <button
                                    key={item.code}
                                    type="button"
                                    onClick={() => changeLanguage(item.code)}
                                    className={`lang-pill ${language === item.code ? 'active' : ''}`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <div className="farmer-chip" title="Active Farmer Profile">
                            <span className="farmer-avatar">R</span>
                            <span className="farmer-chip-label">Ramesh</span>
                        </div>
                    </div>
                </header>

                <main className="main-content">
                    <Outlet />
                </main>
            </div>

            <VoiceAgent />
            <CommandPalette open={isCommandOpen} onOpenChange={setIsCommandOpen} />
        </div>
    );
};

export default Layout;
