import React, { useState, useEffect } from 'react';
import { Tractor, Users, MapPin, Star, ArrowUpRight } from 'lucide-react';
import ActivePoolDashboard from '../components/ActivePoolDashboard';
import EquipmentRentalDetails from '../components/EquipmentRentalDetails';
import RentalConfirmation from '../components/RentalConfirmation';
import LandPoolingOverview from '../components/LandPoolingOverview';
import LandPoolingList from '../components/LandPoolingList';
import LandPoolDetails from '../components/LandPoolDetails';
import MapComponent from '../components/MapComponent';
import ContourDivider from '../components/krishi/ContourDivider';
import { toast } from 'sonner';
import { apiFetch } from '../utils/apiClient';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { useLanguage } from '../context/LanguageContext';
import { localizeStatus } from '../utils/formatters';

const RENTAL_NEXT_ACTIONS = {
    requested: [
        { labelKey: 'colApprove', action: 'approve', cls: 'km-btn-brass' },
        { labelKey: 'cancel', action: 'cancel', cls: 'km-btn-ghost-loam' },
    ],
    approved: [
        { labelKey: 'colStart', action: 'start', cls: 'km-btn-brass' },
        { labelKey: 'cancel', action: 'cancel', cls: 'km-btn-ghost-loam' },
    ],
    ongoing: [
        { labelKey: 'colComplete', action: 'complete', cls: 'km-btn-brass' },
    ],
};

const getEquipmentAsset = (categoryOrName = '') => {
    const val = categoryOrName.toLowerCase();
    if (val.includes('harvester') || val.includes('combine')) return '/assets/harvester.png';
    if (val.includes('drone') || val.includes('spray')) return '/assets/drone.png';
    return '/assets/tractor.png';
};

const CollaborativeFarming = () => {
    const { t, language } = useLanguage();
    const [activeTab, setActiveTab] = useState('equipment');
    const [poolingStage, setPoolingStage] = useState('overview');
    const [selectedPool, setSelectedPool] = useState(null);
    const [joiningPool, setJoiningPool] = useState(false);

    const [bookingStage, setBookingStage] = useState('search');
    const [selectedEquipment, setSelectedEquipment] = useState(null);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [currentBooking, setCurrentBooking] = useState(null);

    const [equipmentCards, setEquipmentCards] = useState([]);
    const [rentalCards, setRentalCards] = useState([]);
    const [landPoolCards, setLandPoolCards] = useState([]);
    const [loadingMarketplace, setLoadingMarketplace] = useState(true);

    const fetchMarketplace = async () => {
        setLoadingMarketplace(true);
        try {
            const res = await apiFetch('/collaborative/marketplace');
            if (res.ok) {
                const data = await res.json();
                setEquipmentCards(Array.isArray(data.equipmentCards) ? data.equipmentCards : []);
                setRentalCards(Array.isArray(data.rentalCards) ? data.rentalCards : []);
                setLandPoolCards(Array.isArray(data.landPoolCards) ? data.landPoolCards : []);
            }
        } catch (err) {
            console.error('Marketplace fetch failed:', err);
        } finally {
            setLoadingMarketplace(false);
        }
    };

    useEffect(() => {
        fetchMarketplace();
    }, []);

    const handleSelectEquipment = (equipment) => {
        setSelectedEquipment(equipment);
        setBookingStage('details');
    };

    const handleFinalizeBooking = async (bookingDetails) => {
        const booking = bookingDetails || currentBooking;
        try {
            if (booking?.listingId && !String(booking.listingId).startsWith('sample-')) {
                const res = await apiFetch('/collaborative/rental', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        listing_id: booking.listingId,
                        start_date: booking.startDate || new Date().toISOString(),
                        end_date: booking.endDate || new Date(Date.now() + 2 * 86400000).toISOString(),
                        payment_method: booking.paymentMethod || 'pay_on_delivery',
                    }),
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(payload.detail || 'Could not create rental booking');
                await fetchMarketplace();
            }
            setShowConfirmation(false);
            setBookingStage('search');
            setSelectedEquipment(null);
            setCurrentBooking(null);
            toast.success('Rental request recorded');
        } catch (err) {
            toast.error(err.message || 'Booking failed');
        }
    };

    const handleRentalTransition = async (rentalId, action) => {
        try {
            const res = await apiFetch(`/collaborative/rental/${encodeURIComponent(rentalId)}/${action}`, {
                method: 'POST',
            });
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(payload.detail || `Could not ${action} rental`);
            toast.success(`Rental ${action}ed`);
            await fetchMarketplace();
        } catch (err) {
            toast.error(err.message || 'Action failed');
        }
    };

    const handleJoinPool = async () => {
        if (!selectedPool) return;
        if (!selectedPool.requestId) {
            setPoolingStage('dashboard');
            return;
        }
        setJoiningPool(true);
        try {
            const res = await apiFetch(`/collaborative/land-pool/${encodeURIComponent(selectedPool.requestId)}/join`, { method: 'POST' });
            const updated = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(updated.detail || 'Could not join pool');
            setSelectedPool((prev) => ({ ...prev, ...updated }));
            toast.success('Joined land pool');
            await fetchMarketplace();
            setPoolingStage('dashboard');
        } catch (err) {
            toast.error(err.message || 'Failed to join pool');
        } finally {
            setJoiningPool(false);
        }
    };

    const handleAdvancePoolStage = async (requestId, nextStage) => {
        try {
            const res = await apiFetch(`/collaborative/land-pool/${encodeURIComponent(requestId)}/advance-stage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ next_stage: nextStage }),
            });
            const updated = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(updated.detail || 'Could not advance stage');
            setSelectedPool((prev) => ({ ...prev, ...updated }));
            toast.success(`Pool advanced to ${String(nextStage).replace(/_/g, ' ')}`);
            await fetchMarketplace();
        } catch (err) {
            toast.error(err.message || 'Failed to advance stage');
        }
    };

    const inSubView = (activeTab === 'equipment' && bookingStage === 'details')
        || (activeTab === 'land' && (poolingStage === 'details' || poolingStage === 'dashboard'));

    const displayEquipment = equipmentCards.map((eq, i) => {
        const rawName = eq.modelName || eq.name || eq.title || eq.equipmentType || eq.category || `Farm Equipment #${i + 1}`;
        const rawRate = eq.pricePerDay ?? eq.ratePerDay ?? eq.dailyRate ?? eq.price_per_day ?? eq.rate_per_day;
        const unit = eq.unit || 'day';
        const formattedPrice = rawRate !== undefined && rawRate !== null && rawRate !== ''
            ? `₹${Number(rawRate).toLocaleString('en-IN')}/${unit}`
            : (typeof eq.price === 'string' && eq.price.trim() ? eq.price : 'Price on request');
        return {
            ...eq,
            id: eq.listingId || eq.id || `eq-${i}`,
            name: rawName,
            image: eq.image || getEquipmentAsset(`${eq.equipmentType || ''} ${eq.category || ''} ${rawName}`),
            ratePerDay: Number(rawRate) || 800,
            price: formattedPrice,
            distance: eq.district || (eq.distanceKm != null ? `${eq.distanceKm} km` : 'Nearby'),
            rating: eq.rating || '4.8',
            owner: eq.ownerName || eq.owner || eq.ownerFarmerId || eq.ownerId || 'Verified Member',
            condition: eq.condition || 'Good',
            hpRequired: eq.hpRequired || null,
            isVerified: eq.isVerified !== false,
        };
    });

    if (inSubView) {
        return (
            <div className="km-page-pad fade-in">
                {showConfirmation && currentBooking && (
                    <RentalConfirmation
                        bookingDetails={currentBooking}
                        onFinalize={handleFinalizeBooking}
                        onClose={() => setShowConfirmation(false)}
                    />
                )}
                {activeTab === 'equipment' ? (
                    <EquipmentRentalDetails
                        equipment={selectedEquipment}
                        onBack={() => { setBookingStage('search'); setSelectedEquipment(null); }}
                        onConfirm={(details) => { setCurrentBooking(details); setShowConfirmation(true); }}
                    />
                ) : poolingStage === 'details' ? (
                    <LandPoolDetails
                        pool={selectedPool}
                        onBack={() => { setPoolingStage('list'); setSelectedPool(null); }}
                        onJoin={handleJoinPool}
                        joining={joiningPool}
                    />
                ) : (
                    <ActivePoolDashboard
                        pool={selectedPool}
                        onBack={() => setPoolingStage('details')}
                        onAdvanceStage={handleAdvancePoolStage}
                    />
                )}
            </div>
        );
    }

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            {showConfirmation && currentBooking && (
                <RentalConfirmation
                    bookingDetails={currentBooking}
                    onFinalize={handleFinalizeBooking}
                    onClose={() => setShowConfirmation(false)}
                />
            )}

            {/* Open Sky Header + Map */}
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {t('colTitle')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)' }}>
                            {t('colSub')}
                        </p>
                    </div>
                    <AnimatedTabs
                        layoutId="collaborative-tabs"
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { id: 'equipment', label: t('colTabEquip'), icon: Tractor },
                            { id: 'land', label: t('colTabLand'), icon: Users },
                        ]}
                    />
                </div>

                {activeTab === 'equipment' ? (
                    <div style={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid var(--km-border)' }}>
                        <MapComponent
                            lat={30.9010}
                            lon={75.8573}
                            height="210px"
                            zoom={12}
                            markers={[
                                { lat: 30.91, lon: 75.85, popupText: 'Tractor (2.5 km)' },
                                { lat: 30.89, lon: 75.87, popupText: 'Harvester (5.0 km)' },
                            ]}
                        />
                    </div>
                ) : poolingStage === 'overview' ? (
                    <LandPoolingOverview
                        pools={landPoolCards}
                        onJoinClick={() => setPoolingStage('list')}
                        onOpenDashboard={(pool) => {
                            setSelectedPool({ ...pool, name: `${pool.cropPreference || 'Crop'} Collective (${pool.district || 'Local'})`, location: pool.district });
                            setPoolingStage('dashboard');
                        }}
                    />
                ) : (
                    <LandPoolingList
                        pools={landPoolCards}
                        onSelectPool={(pool) => { setSelectedPool(pool); setPoolingStage('details'); }}
                        onBack={() => setPoolingStage('overview')}
                    />
                )}
            </div>

            {activeTab === 'equipment' && (
                <>
                    <ContourDivider />

                    {/* Carved Black-Loam Equipment Marketplace & Rental Lifecycle */}
                    <section className="km-loam-plate">
                        <div className="km-loam-inner" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                            <div>
                                <div className="km-section-head">
                                    <span>{t('colAvailable')}</span>
                                    <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>
                                        {loadingMarketplace ? '...' : `${displayEquipment.length} ${t('colListed')}`}
                                    </span>
                                </div>

                                {loadingMarketplace ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px' }}>
                                        <div className="km-skeleton" style={{ width: '74%' }} />
                                        <div className="km-skeleton" style={{ width: '58%' }} />
                                    </div>
                                ) : displayEquipment.length === 0 ? (
                                    <p style={{ margin: 0, color: 'rgba(243,236,224,0.65)', fontSize: '0.9rem' }}>
                                        {t('colNoEquip')}
                                    </p>
                                ) : (
                                    <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                                        {displayEquipment.map((eq) => (
                                            <div
                                                key={eq.id}
                                                onClick={() => handleSelectEquipment(eq)}
                                                style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: '68px minmax(0, 1fr) auto',
                                                    gap: '16px',
                                                    alignItems: 'center',
                                                    padding: '16px 0',
                                                    borderBottom: '1px dashed rgba(243,236,224,0.16)',
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <div style={{ width: '68px', height: '52px', borderRadius: '10px', background: 'rgba(255,248,235,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                                    <img src={eq.image} alt={eq.name} style={{ width: '88%', height: '88%', objectFit: 'contain' }} />
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontSize: '1.05rem', fontWeight: 700 }}>{eq.name}</span>
                                                        <span className="km-num" style={{ fontSize: '0.68rem', color: '#f5b726', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                                            <Star size={11} fill="currentColor" /> {eq.rating}
                                                        </span>
                                                    </div>
                                                    <div style={{ fontSize: '0.78rem', color: 'rgba(243,236,224,0.65)', marginTop: '2px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                                        <span>{eq.owner}</span>
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><MapPin size={12} /> {eq.distance}</span>
                                                        {eq.hpRequired && <span>{eq.hpRequired} HP</span>}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                    <span className="km-num" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f5b726', whiteSpace: 'nowrap' }}>{eq.price}</span>
                                                    <ArrowUpRight size={16} color="#f5b726" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {rentalCards.length > 0 && (
                                <div>
                                    <div className="km-section-head">
                                        <span>{t('colRequests')}</span>
                                        <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.65 }}>{rentalCards.length}</span>
                                    </div>
                                    <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                                        {rentalCards.map((r) => {
                                            const actions = RENTAL_NEXT_ACTIONS[(r.status || 'requested').toLowerCase()] || [];
                                            return (
                                                <div key={r.rentalId} style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    flexWrap: 'wrap',
                                                    gap: '12px',
                                                    padding: '14px 0',
                                                    borderBottom: '1px dashed rgba(243,236,224,0.16)',
                                                }}>
                                                    <div>
                                                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Booking #{r.rentalId}</div>
                                                        <div className="km-num" style={{ fontSize: '0.72rem', color: 'rgba(243,236,224,0.62)' }}>
                                                            {localizeStatus(r.status || 'requested', language)} · ₹{r.totalCost}
                                                        </div>
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        {actions.map((act) => (
                                                            <button key={act.action} type="button" className={act.cls} style={{ padding: '6px 13px', fontSize: '0.76rem' }} onClick={() => handleRentalTransition(r.rentalId, act.action)}>
                                                                {t(act.labelKey)}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </>
            )}
        </div>
    );
};

export default CollaborativeFarming;
