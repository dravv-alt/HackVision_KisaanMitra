import React, { useState } from 'react';
import { Check, Calendar, Banknote, Mic, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const RentalConfirmation = ({ bookingDetails, onFinalize, onClose }) => {
    const { t } = useLanguage();
    const [isConfirming, setIsConfirming] = useState(false);

    const paymentLabel = (method) => {
        if (method === 'online') return t('eqPayOnline');
        if (method === 'credit') return t('eqPayCredit');
        return t('eqPayDelivery');
    };

    const handleConfirm = async () => {
        setIsConfirming(true);
        try {
            await onFinalize(bookingDetails);
        } finally {
            setIsConfirming(false);
        }
    };

    return (
        <div className="km-sheet-backdrop" onClick={onClose}>
            <div
                className="km-sheet"
                style={{ maxWidth: '430px', borderRadius: '22px', padding: '26px' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '14px',
                            background: 'rgba(245,183,38,0.16)',
                            color: '#f5b726',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                        }}>
                            <Check size={22} strokeWidth={2.8} />
                        </div>
                        <div>
                            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f7f1e6' }}>{t('rcTitle')}</h2>
                            <p style={{ margin: '2px 0 0 0', fontSize: '0.82rem', color: 'rgba(243,236,224,0.68)' }}>{t('rcSubtitle')}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('cancel')}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '999px',
                            border: '1px solid rgba(243,236,224,0.18)',
                            background: 'transparent',
                            color: '#f3ece0',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                        }}
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Summary block */}
                <div style={{ borderTop: '1px solid rgba(243,236,224,0.16)', borderBottom: '1px solid rgba(243,236,224,0.16)', padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                    <div>
                        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(243,236,224,0.58)', fontWeight: 700 }}>
                            {t('rcModelDetails')}
                        </div>
                        <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#f7f1e6', marginTop: '2px' }}>
                            {bookingDetails.name || 'Equipment'}
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(243,236,224,0.58)' }}>
                                <Calendar size={12} /> {t('rcDuration')}
                            </div>
                            <div className="km-num" style={{ fontWeight: 800, fontSize: '1rem', marginTop: '4px', color: '#f7f1e6' }}>
                                {bookingDetails.days || 1} {t('eqDays')}
                            </div>
                            <div className="km-num" style={{ fontSize: '0.7rem', color: 'rgba(243,236,224,0.56)', marginTop: '2px' }}>
                                {bookingDetails.startDate ? `${bookingDetails.startDate.slice(0, 10)} → ${(bookingDetails.endDate || '').slice(0, 10)}` : t('rcSelectedDates')}
                            </div>
                        </div>

                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(243,236,224,0.58)' }}>
                                <Banknote size={12} /> {t('rcTotal')}
                            </div>
                            <div className="km-num" style={{ fontWeight: 800, fontSize: '1.15rem', marginTop: '4px', color: '#f5b726' }}>
                                ₹{Number(bookingDetails.totalCost || 0).toLocaleString('en-IN')}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#8ce063', fontWeight: 600, marginTop: '2px' }}>
                                {paymentLabel(bookingDetails.paymentMethod)}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Voice cue */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '14px', background: 'rgba(245,183,38,0.1)', border: '1px solid rgba(245,183,38,0.22)', marginBottom: '20px' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '999px', background: '#f5b726', color: '#1b1510', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Mic size={18} />
                    </div>
                    <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#f7f1e6' }}>
                        {isConfirming ? t('rcVoiceConfirming') : t('rcVoicePrompt')}
                    </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '10px' }}>
                    <button type="button" className="km-btn-ghost-loam" onClick={onClose} disabled={isConfirming}>
                        {t('cancel')}
                    </button>
                    <button type="button" className="km-btn-brass" onClick={handleConfirm} disabled={isConfirming} style={{ padding: '11px 18px' }}>
                        {isConfirming ? t('rcConfirming') : (<>{t('rcConfirm')} <Check size={17} /></>)}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RentalConfirmation;
