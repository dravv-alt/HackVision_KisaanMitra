import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import FarmingCalendar from '../components/Calendar/FarmingCalendar';

const FarmingCalendarPage = () => {
    const { t } = useLanguage();
    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
                <h1 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)', fontWeight: 800, margin: '0 0 4px 0' }}>
                    {t('farmingCalendar')}
                </h1>
                <p style={{ fontSize: '0.94rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                    {t('stageCalendarDesc')}
                </p>
            </div>

            <FarmingCalendar compact={false} />
        </div>
    );
};

export default FarmingCalendarPage;
