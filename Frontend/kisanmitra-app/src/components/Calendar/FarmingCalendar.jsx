import React, { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { useNavigate } from 'react-router-dom';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import addMonths from 'date-fns/addMonths';
import subMonths from 'date-fns/subMonths';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './calendar.css';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const locales = {
    'en-US': enUS,
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek,
    getDay,
    locales,
});

const EventComponent = ({ event }) => {
    let bgColor = '#2F6F3E'; // Default Neem Green
    if (event.type === 'check') bgColor = '#E59C0B'; // Marigold
    if (event.type === 'market') bgColor = '#A63210'; // Terracotta
    if (event.type === 'water') bgColor = '#0369A1'; // Sky

    return (
        <div style={{ backgroundColor: bgColor, padding: '2px 5px', borderRadius: '4px', fontSize: '0.8rem', color: 'white' }}>
            {event.title}
        </div>
    );
};

const CustomToolbar = (toolbar) => {
    const { t } = useLanguage();
    const goToBack = () => {
        toolbar.onNavigate('DATE', subMonths(toolbar.date, 1));
    };
    const goToNext = () => {
        toolbar.onNavigate('DATE', addMonths(toolbar.date, 1));
    };
    const goToCurrent = () => {
        toolbar.onNavigate('TODAY');
    };

    const label = () => {
        const date = toolbar.date;
        return (
            <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--color-text-dark)' }}>
                {format(date, 'MMMM yyyy')}
            </span>
        );
    };

    return (
        <div className="rbc-toolbar" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="rbc-btn-group">
                    <button type="button" onClick={goToBack} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
                        <ChevronLeft size={20} />
                    </button>
                    <button type="button" onClick={goToNext} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
                        <ChevronRight size={20} />
                    </button>
                </span>
                <span className="rbc-toolbar-label" style={{ margin: 0, padding: 0 }}>{label()}</span>
            </div>

            <span className="rbc-btn-group">
                <button type="button" onClick={goToCurrent} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'white', fontSize: '0.85rem' }}>
                    {t('calToday')}
                </button>
                {/* View toggles can go here if needed */}
            </span>
        </div>
    );
};

const FarmingCalendar = ({ compact = false, style, onOpenCalendar }) => {
    // If compact (Dashboard), show Agenda or Week view with limited height
    // If full (Farm Management), show Month view with full height

    const navigate = useNavigate();
    const { t } = useLanguage();
    const [events, setEvents] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const res = await fetch('/api/v1/dashboard/timeline');
                const data = await res.json();

                // Convert string dates back to Date objects
                const parsedEvents = data
                    .map((evt) => {
                        const start = evt.start ? new Date(evt.start) : null;
                        const end = evt.end ? new Date(evt.end) : null;

                        if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
                            return null;
                        }

                        return {
                            ...evt,
                            start,
                            end,
                        };
                    })
                    .filter(Boolean);

                setEvents(parsedEvents);
            } catch (error) {
                console.error("Failed to fetch calendar events:", error);
            }
        };

        fetchEvents();
    }, []);

    const handleOpenCalendar = () => {
        if (typeof onOpenCalendar === 'function') {
            onOpenCalendar();
            return;
        }

        navigate('/farm-management/calendar');
    };

    return (
        <div className={`card ${compact ? 'calendar-compact' : ''}`} style={{ ...style, height: compact ? '400px' : '550px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '8px', backgroundColor: 'rgba(33, 150, 243, 0.1)', borderRadius: '8px', color: '#2196F3' }}>
                        <CalendarIcon size={24} />
                    </div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0 }}>
                        {compact ? t('calTodayTasks') : t('calFarmingTitle')}
                    </h3>
                </div>
                {compact && (
                    <button
                        type="button"
                        onClick={handleOpenCalendar}
                        style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--color-border)',
                            backgroundColor: 'white',
                            fontSize: '0.8rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            color: 'var(--color-primary-green)'
                        }}
                    >
                        {t('calOpenFull')}
                    </button>
                )}
            </div>

            <Calendar
                localizer={localizer}
                events={events}
                date={currentDate}
                onNavigate={(nextDate) => setCurrentDate(nextDate)}
                startAccessor="start"
                endAccessor="end"
                style={{ flex: 1 }}
                views={compact ? ['agenda', 'day'] : ['month', 'week', 'day', 'agenda']}
                defaultView={compact ? 'agenda' : 'month'}
                components={{
                    event: EventComponent,
                    toolbar: CustomToolbar
                }}
            />

            {compact && events.length === 0 && (
                <div style={{ marginTop: '8px', fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <span>{t('calEmptyHint')}</span>
                    <button
                        type="button"
                        onClick={handleOpenCalendar}
                        style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--color-primary-green)',
                            fontWeight: '700',
                            cursor: 'pointer'
                        }}
                    >
                        {t('calAddTask')}
                    </button>
                </div>
            )}
        </div>
    );
};

export default FarmingCalendar;
