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

const getEventAccent = (type) => {
    if (type === 'check') return '#e59c0b';
    if (type === 'market') return '#c8431b';
    if (type === 'water') return '#0c5f8a';
    return '#4e9a3f';
};

const EventComponent = ({ event }) => (
    <div style={{ backgroundColor: getEventAccent(event.type), padding: '2px 5px', borderRadius: '4px', fontSize: '0.78rem', color: '#f7f1e6' }}>
        {event.title}
    </div>
);

const CustomToolbar = (toolbar) => {
    const { t } = useLanguage();
    return (
        <div className="rbc-toolbar" style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="rbc-btn-group">
                    <button type="button" onClick={() => toolbar.onNavigate('DATE', subMonths(toolbar.date, 1))} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
                        <ChevronLeft size={18} />
                    </button>
                    <button type="button" onClick={() => toolbar.onNavigate('DATE', addMonths(toolbar.date, 1))} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px' }}>
                        <ChevronRight size={18} />
                    </button>
                </span>
                <span className="rbc-toolbar-label" style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                    {format(toolbar.date, 'MMMM yyyy')}
                </span>
            </div>
            <button type="button" onClick={() => toolbar.onNavigate('TODAY')} className="km-btn-secondary" style={{ padding: '5px 12px', fontSize: '0.8rem' }}>
                {t('calToday')}
            </button>
        </div>
    );
};

const FarmingCalendar = ({ compact = false, style, onOpenCalendar }) => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [events, setEvents] = useState([]);
    const [currentDate, setCurrentDate] = useState(new Date());

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const res = await fetch('/api/v1/dashboard/timeline');
                const data = await res.json();
                const parsedEvents = (Array.isArray(data) ? data : [])
                    .map((evt) => {
                        const start = evt.start ? new Date(evt.start) : null;
                        const end = evt.end ? new Date(evt.end) : null;
                        if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
                            return null;
                        }
                        return { ...evt, start, end };
                    })
                    .filter(Boolean)
                    .sort((a, b) => a.start - b.start);
                setEvents(parsedEvents);
            } catch (error) {
                console.error('Failed to fetch calendar events:', error);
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

    const locale = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';

    /* Compact mode: native KisaanMitra ruled agenda strip matching Bahi-Khata & Mandi */
    if (compact) {
        const preview = events.slice(0, 4);
        return (
            <div style={style}>
                <div className="km-section-head">
                    <span>{t('calTodayTasks')}</span>
                    <button
                        type="button"
                        onClick={handleOpenCalendar}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--km-brass-500)',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                        }}
                    >
                        {t('calOpenFull')} →
                    </button>
                </div>

                {preview.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {preview.map((evt, idx) => (
                            <div
                                key={evt.id || idx}
                                onClick={handleOpenCalendar}
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '10px',
                                    paddingBottom: '7px',
                                    borderBottom: '1px dashed rgba(243,236,224,0.2)',
                                    fontSize: '0.84rem',
                                    cursor: 'pointer',
                                }}
                            >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                    <span style={{ width: '7px', height: '7px', borderRadius: '999px', background: getEventAccent(evt.type), flexShrink: 0 }} />
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                                        {evt.title}
                                    </span>
                                </span>
                                <span className="km-num" style={{ fontSize: '0.7rem', color: 'rgba(243,236,224,0.62)', flexShrink: 0 }}>
                                    {evt.start.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{
                        padding: '14px 0',
                        borderTop: '1px dashed rgba(243,236,224,0.22)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        alignItems: 'flex-start',
                    }}>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(243,236,224,0.72)' }}>
                            {t('calEmptyHint')}
                        </p>
                        <button type="button" className="km-btn-brass" onClick={handleOpenCalendar}>
                            {t('calAddTask')} →
                        </button>
                    </div>
                )}
            </div>
        );
    }

    /* Full mode (/farm-management/calendar): complete month/week/day/agenda grid */
    return (
        <div
            style={{
                height: '560px',
                ...style,
                display: 'flex',
                flexDirection: 'column',
                padding: '20px',
                borderRadius: '18px',
                background: 'rgba(255, 248, 235, 0.04)',
                border: '1px solid var(--km-border)',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(229, 156, 11, 0.16)', color: 'var(--km-brass-700)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CalendarIcon size={18} />
                </div>
                <h3 style={{ fontSize: '1.18rem', fontWeight: 800, margin: 0 }}>
                    {t('calFarmingTitle')}
                </h3>
            </div>

            <Calendar
                localizer={localizer}
                events={events}
                date={currentDate}
                onNavigate={(nextDate) => setCurrentDate(nextDate)}
                startAccessor="start"
                endAccessor="end"
                style={{ flex: 1 }}
                views={['month', 'week', 'day', 'agenda']}
                defaultView="month"
                components={{
                    event: EventComponent,
                    toolbar: CustomToolbar,
                }}
            />
        </div>
    );
};

export default FarmingCalendar;
