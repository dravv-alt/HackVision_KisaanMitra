import React, { useState } from 'react';
import { ArrowLeft, Star, MapPin, Truck, Check, Mic, ShieldCheck, Tractor } from 'lucide-react';
import MapComponent from './MapComponent';
import ContourDivider from './krishi/ContourDivider';
import { useLanguage } from '../context/LanguageContext';

const EquipmentRentalDetails = ({ equipment, onBack, onConfirm }) => {
    const { t } = useLanguage();
    const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [endDate, setEndDate] = useState(() => new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10));
    const [paymentMethod, setPaymentMethod] = useState('pay_on_delivery');

    const startMs = new Date(startDate).getTime();
    const endMs = new Date(endDate).getTime();
    const days = Math.max(1, Math.round((endMs - startMs) / 86400000) || 1);

    const dailyRate = equipment.ratePerDay
        ? Number(equipment.ratePerDay)
        : equipment.price
            ? (parseInt(String(equipment.price).replace(/[^\d]/g, ''), 10) || 800)
            : 800;
    const totalCost = dailyRate * days;
    const ownerName = equipment.owner || 'Ramesh Kumar';
    const ownerInitials = ownerName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '48px' }}>
            {/* Top Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                    type="button"
                    onClick={onBack}
                    className="km-btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                >
                    <ArrowLeft size={16} /> {t('goBack')}
                </button>
                <h1 style={{ fontSize: 'clamp(1.45rem, 2.4vw, 1.9rem)', fontWeight: 800, margin: 0 }}>
                    {t('eqDetailsTitle')}
                </h1>
            </div>

            {/* Open Sky Equipment Showcase */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '24px', alignItems: 'stretch' }}>
                <div style={{
                    borderRadius: '20px',
                    overflow: 'hidden',
                    border: '1px solid var(--km-border)',
                    background: 'rgba(252,248,240,0.65)',
                    position: 'relative',
                    minHeight: '250px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}>
                    {equipment.image ? (
                        <img
                            src={equipment.image}
                            alt={equipment.name}
                            style={{ width: '100%', height: '100%', maxHeight: '300px', objectFit: 'contain', padding: '18px' }}
                        />
                    ) : (
                        <Tractor size={64} color="var(--km-leaf-700)" strokeWidth={1.6} />
                    )}
                    <span className="km-badge km-badge-green" style={{ position: 'absolute', bottom: '14px', left: '14px' }}>
                        <Check size={13} strokeWidth={3} /> {t('eqVerified')}
                    </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '18px' }}>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                            <h2 style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.1rem)', fontWeight: 800, margin: 0, lineHeight: 1.08 }}>
                                {equipment.name || 'Rotavator (7 ft)'}
                            </h2>
                            <span className="km-num km-badge km-badge-marigold">
                                <Star size={12} fill="currentColor" /> {equipment.rating || '4.8'}
                            </span>
                        </div>
                        <p style={{ margin: '10px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)', lineHeight: 1.55 }}>
                            {t('eqAboutDesc')}
                        </p>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                        gap: '14px',
                        paddingTop: '14px',
                        borderTop: '1px solid var(--km-border)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '999px',
                                background: '#1b1510',
                                color: '#f5b726',
                                fontWeight: 800,
                                fontSize: '0.82rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}>
                                {ownerInitials}
                            </div>
                            <div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--km-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>{t('eqOwnedBy')}</div>
                                <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{ownerName}</div>
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--km-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>{t('eqCondition')}</div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{equipment.condition || t('eqConditionGood')}</div>
                        </div>
                        <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--km-ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>{t('eqHpReq')}</div>
                            <div className="km-num" style={{ fontSize: '0.88rem', fontWeight: 700 }}>{equipment.hpRequired ? `${equipment.hpRequired} HP` : '45-50 HP'}</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--km-ink-secondary)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <MapPin size={15} color="#2f6f3e" /> {equipment.distance || '2.5 km'} {t('eqAway')}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Truck size={15} color="#b87800" /> {t('eqSelfPickup')} · {t('eqNoTransport')}
                        </span>
                    </div>
                </div>
            </div>

            <ContourDivider />

            {/* Carved Black-Loam Booking Plate + Map */}
            <section className="km-loam-plate" style={{ borderRadius: '22px', padding: '28px 24px', margin: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px', alignItems: 'start' }}>
                    {/* Location */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div className="km-section-head">
                            <span>{t('eqLocation')}</span>
                            <span className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726' }}>{equipment.distance || '2.5 km'}</span>
                        </div>
                        <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(243,236,224,0.18)' }}>
                            <MapComponent
                                lat={30.91}
                                lon={75.85}
                                height="220px"
                                zoom={13}
                                markers={[{ lat: 30.91, lon: 75.85, popupText: equipment.name }]}
                            />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'rgba(243,236,224,0.68)' }}>
                            <ShieldCheck size={15} color="#8ce063" />
                            <span>{t('eqSecureNote')}</span>
                        </div>
                    </div>

                    {/* Booking Form */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid rgba(243,236,224,0.16)', paddingBottom: '14px' }}>
                            <div>
                                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.6)', fontWeight: 700 }}>
                                    {t('eqDailyRate')}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                    <span className="km-num" style={{ fontSize: '2rem', fontWeight: 800, color: '#f5b726' }}>
                                        ₹{dailyRate.toLocaleString('en-IN')}
                                    </span>
                                    <span style={{ fontSize: '0.84rem', color: 'rgba(243,236,224,0.65)' }}>
                                        / {equipment.unit || t('eqPerDay')}
                                    </span>
                                </div>
                            </div>
                            <span style={{
                                padding: '4px 10px',
                                borderRadius: '999px',
                                background: 'rgba(140,224,99,0.16)',
                                color: '#8ce063',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                            }}>
                                {equipment.availability || t('eqAvailableNow')}
                            </span>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'rgba(243,236,224,0.72)', marginBottom: '8px' }}>
                                {t('eqRentalDates')} ({days} {t('eqDays')})
                            </label>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <input
                                    type="date"
                                    className="km-input-line km-num"
                                    value={startDate}
                                    min={new Date().toISOString().slice(0, 10)}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                                <input
                                    type="date"
                                    className="km-input-line km-num"
                                    value={endDate}
                                    min={startDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'rgba(243,236,224,0.72)', marginBottom: '6px' }}>
                                {t('eqPaymentMethod')}
                            </label>
                            <select
                                className="km-select-line"
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                            >
                                <option value="pay_on_delivery">{t('eqPayDelivery')}</option>
                                <option value="online">{t('eqPayOnline')}</option>
                                <option value="credit">{t('eqPayCredit')}</option>
                            </select>
                        </div>

                        <div style={{ borderTop: '1px dashed rgba(243,236,224,0.18)', borderBottom: '1px dashed rgba(243,236,224,0.18)', padding: '14px 0', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(243,236,224,0.72)' }}>
                                <span className="km-num">₹{dailyRate.toLocaleString('en-IN')} × {days} {t('eqDays')}</span>
                                <span className="km-num">₹{totalCost.toLocaleString('en-IN')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(243,236,224,0.72)' }}>
                                <span>{t('eqServiceFee')}</span>
                                <span style={{ color: '#8ce063', fontWeight: 700 }}>{t('eqFree')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, paddingTop: '6px' }}>
                                <span>{t('eqTotal')}</span>
                                <span className="km-num" style={{ color: '#f5b726' }}>₹{totalCost.toLocaleString('en-IN')}</span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                            <button
                                type="button"
                                className="km-btn-brass"
                                style={{ flex: 1, padding: '12px 18px' }}
                                onClick={() => onConfirm({
                                    ...equipment,
                                    listingId: equipment.listingId || equipment.id,
                                    startDate: new Date(startDate).toISOString(),
                                    endDate: new Date(endDate).toISOString(),
                                    paymentMethod,
                                    totalCost,
                                    days,
                                })}
                            >
                                <Check size={17} /> {t('eqConfirmBooking')}
                            </button>
                            <button
                                type="button"
                                className="km-btn-ghost-loam"
                                onClick={() => window.dispatchEvent(new Event('kisanmitra:open-voice'))}
                            >
                                <Mic size={16} /> {t('eqRequestVoice')}
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default EquipmentRentalDetails;
