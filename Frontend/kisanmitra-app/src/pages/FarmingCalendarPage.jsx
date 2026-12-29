import React from 'react';
import FarmingCalendar from '../components/Calendar/FarmingCalendar';

const FarmingCalendarPage = () => {
    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
                <h2 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 4px 0', color: 'var(--km-ink)' }}>Calendar & Tasks</h2>
                <p style={{ fontSize: '0.96rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                    Plan and track irrigation, spraying, harvesting, and mandi trips.
                </p>
            </div>

            <FarmingCalendar compact={false} />
        </div>
    );
};

export default FarmingCalendarPage;
