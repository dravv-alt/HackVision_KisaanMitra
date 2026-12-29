import React, { useState, useEffect } from 'react';
import {
    Tractor,
    Users,
    MapPin,
    Filter,
    Star,
    Layers,
    RefreshCcw,
    Clock,
    ArrowRight
} from 'lucide-react';
import ActivePoolDashboard from '../components/ActivePoolDashboard';
import EquipmentRentalDetails from '../components/EquipmentRentalDetails';
import RentalConfirmation from '../components/RentalConfirmation';
import LandPoolingOverview from '../components/LandPoolingOverview';
import LandPoolingList from '../components/LandPoolingList';
import LandPoolDetails from '../components/LandPoolDetails';
import MapComponent from '../components/MapComponent';
import { toast } from 'sonner';
import { apiFetch } from '../utils/apiClient';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import SpotlightCard from '../components/ui/SpotlightCard';
import '../styles/global.css';

const FALLBACK_EQUIPMENT = [
    {
        id: 'sample-eq-1',
        image: '/assets/tractor.png',
        name: 'Mahindra Novo 755 DI',
        rating: '4.8',
        ratePerDay: 800,
        unit: 'hr',
        price: '₹800/hr',
        distance: '2.5 km',
        owner: 'Surjit Singh',
        availability: 'available'
    },
    {
        id: 'sample-eq-2',
        image: '/assets/harvester.png',
        name: 'Class Dominator Harvester',
        rating: '4.9',
        ratePerDay: 2500,
        unit: 'acre',
        price: '₹2,500/acre',
        distance: '5.0 km',
        owner: 'Gurpreet Farms',
        availability: 'available'
    },
    {
        id: 'sample-eq-3',
        image: '/assets/drone.png',
        name: 'DJI Agras T30 Spraying Drone',
        rating: '4.7',
        ratePerDay: 1200,
        unit: 'day',
        price: '₹1,200/day',
        distance: '3.2 km',
        owner: 'Village Cooperative',
        availability: 'available'
    }
];

const RENTAL_NEXT_ACTIONS = {
    requested: [
        { label: 'Approve', action: 'approve', color: 'var(--color-primary-green)' },
        { label: 'Cancel', action: 'cancel', color: '#D32F2F' }
    ],
    approved: [
        { label: 'Start Rental', action: 'start', color: '#1976D2' },
        { label: 'Cancel', action: 'cancel', color: '#D32F2F' }
    ],
    ongoing: [
        { label: 'Complete', action: 'complete', color: 'var(--color-primary-green)' }
    ]
};

const CollaborativeFarming = () => {
    const [activeTab, setActiveTab] = useState('equipment'); // equipment | land

    // Land Pooling Flow State
    const [poolingStage, setPoolingStage] = useState('overview'); // overview | list | details | dashboard
    const [selectedPool, setSelectedPool] = useState(null);
    const [joiningPool, setJoiningPool] = useState(false);

    // Equipment Rental Flow State
    const [bookingStage, setBookingStage] = useState('search'); // search | details
    const [selectedEquipment, setSelectedEquipment] = useState(null);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [currentBooking, setCurrentBooking] = useState(null);

    // Backend State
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

    // ----- Handlers: Equipment Rental -----
    const handleSelectEquipment = (equipment) => {
        setSelectedEquipment(equipment);
        setBookingStage('details');
    };

    const handleBackToSearch = () => {
        setBookingStage('search');
        setSelectedEquipment(null);
    };

    const handleConfirmBooking = (bookingDetails) => {
        setCurrentBooking(bookingDetails);
        setShowConfirmation(true);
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
                        payment_method: booking.paymentMethod || 'pay_on_delivery'
                    })
                });
                const payload = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(payload.detail || 'Could not create rental booking');
                }
                await fetchMarketplace();
            }
            setShowConfirmation(false);
            setBookingStage('search');
            setSelectedEquipment(null);
            setCurrentBooking(null);
            toast.success('Booking confirmed! Rental request recorded.');
        } catch (err) {
            toast.error(err.message || 'Booking failed');
        }
    };

    const handleRentalTransition = async (rentalId, action) => {
        try {
            const res = await apiFetch(`/collaborative/rental/${encodeURIComponent(rentalId)}/${action}`, {
                method: 'POST'
            });
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(payload.detail || `Could not ${action} rental`);
            }
            toast.success(`Rental ${action}ed`);
            await fetchMarketplace();
        } catch (err) {
            toast.error(err.message || 'Action failed');
        }
    };

    // ----- Handlers: Land Pooling -----
    const handleJoinClick = () => setPoolingStage('list');
    const handleSelectPool = (pool) => {
        setSelectedPool(pool);
        setPoolingStage('details');
    };
    const handleJoinPool = async () => {
        if (!selectedPool) return;
        if (!selectedPool.requestId) {
            setPoolingStage('dashboard');
            return;
        }
        setJoiningPool(true);
        try {
            const res = await apiFetch(`/collaborative/land-pool/${encodeURIComponent(selectedPool.requestId)}/join`, {
                method: 'POST'
            });
            const updated = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(updated.detail || 'Could not join pool');
            }
            setSelectedPool((prev) => ({ ...prev, ...updated }));
            toast.success('Joined land pool!');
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
                body: JSON.stringify({ next_stage: nextStage })
            });
            const updated = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(updated.detail || 'Could not advance stage');
            }
            setSelectedPool((prev) => ({ ...prev, ...updated }));
            toast.success(`Pool advanced to ${String(nextStage).replace(/_/g, ' ')}`);
            await fetchMarketplace();
        } catch (err) {
            toast.error(err.message || 'Failed to advance stage');
        }
    };
    const handleBackToOverview = () => setPoolingStage('overview');
    const handleBackToList = () => {
        setPoolingStage('list');
        setSelectedPool(null);
    };
    const handleBackToDetails = () => setPoolingStage('details');

    // Render Logic for Land Pooling Tab
    const renderLandPoolingContent = () => {
        switch (poolingStage) {
            case 'overview':
                return (
                    <LandPoolingOverview
                        pools={landPoolCards}
                        onJoinClick={handleJoinClick}
                        onOpenDashboard={(pool) => {
                            setSelectedPool({
                                ...pool,
                                name: `${pool.cropPreference || 'Crop'} Collective (${pool.district || 'Local'})`,
                                location: pool.district
                            });
                            setPoolingStage('dashboard');
                        }}
                    />
                );
            case 'list':
                return <LandPoolingList pools={landPoolCards} onSelectPool={handleSelectPool} onBack={handleBackToOverview} />;
            case 'details':
                return <LandPoolDetails pool={selectedPool} onBack={handleBackToList} onJoin={handleJoinPool} joining={joiningPool} />;
            case 'dashboard':
                return <ActivePoolDashboard pool={selectedPool} onBack={handleBackToDetails} onAdvanceStage={handleAdvancePoolStage} />;
            default:
                return <LandPoolingOverview pools={landPoolCards} onJoinClick={handleJoinClick} />;
        }
    };

    return (
        <div style={{ backgroundColor: '#F9FBF4', minHeight: 'calc(100vh - 60px)', padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            {/* Conditional Rental Confirmation Overlay */}
            {showConfirmation && currentBooking && (
                <RentalConfirmation
                    bookingDetails={currentBooking}
                    onFinalize={handleFinalizeBooking}
                    onClose={() => setShowConfirmation(false)}
                />
            )}

            {/* HEADER & TABS - RESTORED TO ORIGINAL CLEAN DESIGN */}
            {!(activeTab === 'equipment' && bookingStage === 'details') &&
                !(activeTab === 'land' && (poolingStage === 'details' || poolingStage === 'dashboard')) && (
                    <>
                        <div style={{ marginBottom: '24px' }}>
                            <h2 style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--color-text-dark)', marginBottom: '8px' }}>Collaborative Farming</h2>
                            <p style={{ color: 'var(--color-text-muted)', fontSize: '1.1rem' }}>Share resources to reduce costs and increase profit.</p>
                        </div>

                        <div style={{ marginBottom: '26px' }}>
                            <AnimatedTabs
                                layoutId="collaborative-tabs"
                                activeTab={activeTab}
                                onChange={setActiveTab}
                                tabs={[
                                    { id: 'equipment', label: 'Equipment Rental', icon: Tractor },
                                    { id: 'land', label: 'Land Pooling', icon: Users },
                                ]}
                            />
                        </div>
                    </>
                )}

            {/* CONTENT RENDER */}
            {activeTab === 'equipment' ? (
                bookingStage === 'details' ? (
                    <EquipmentRentalDetails
                        equipment={selectedEquipment}
                        onBack={handleBackToSearch}
                        onConfirm={handleConfirmBooking}
                    />
                ) : (
                    <EquipmentRentalSection
                        equipmentList={equipmentCards}
                        rentals={rentalCards}
                        loading={loadingMarketplace}
                        onSelectEquipment={handleSelectEquipment}
                        onRentalTransition={handleRentalTransition}
                    />
                )
            ) : (
                renderLandPoolingContent()
            )}

        </div>
    );
};

const getEquipmentAsset = (categoryOrName = '') => {
    const val = categoryOrName.toLowerCase();
    if (val.includes('harvester') || val.includes('combine')) return '/assets/harvester.png';
    if (val.includes('drone') || val.includes('spray')) return '/assets/drone.png';
    return '/assets/tractor.png';
};

const EquipmentRentalSection = ({ equipmentList = [], rentals = [], loading, onSelectEquipment, onRentalTransition }) => {
    const displayEquipment = equipmentList.length > 0
        ? equipmentList.map((eq, i) => {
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
                distance: eq.district || `${eq.distanceKm ?? 3.0} km`,
                rating: eq.rating || '4.8',
                owner: eq.ownerName || eq.owner || eq.ownerFarmerId || eq.ownerId || 'Verified Member',
                condition: eq.condition || 'Good',
                hpRequired: eq.hpRequired || null,
                isVerified: eq.isVerified !== false,
            };
        })
        : FALLBACK_EQUIPMENT;

    return (
        <div>
            {/* Hero & Map Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '22px',
                marginBottom: '24px'
            }}>
                {/* Hero Card */}
                <div style={{
                    position: 'relative',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    height: '350px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.05)'
                }}>
                    <img
                        src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=1000"
                        alt="Farming Banner"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(to top, rgba(0,0,0,0.4), transparent)',
                        display: 'flex',
                        alignItems: 'flex-end',
                        padding: '40px'
                    }}>
                        <h2 style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'white', maxWidth: '70%', lineHeight: '1.2' }}>
                            Connecting Farmers, Growing Together
                        </h2>
                    </div>
                </div>

                {/* Map Card */}
                <div style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column', backgroundColor: 'white', borderRadius: '24px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                        <MapComponent
                            lat={30.9010}
                            lon={75.8573}
                            height="100%"
                            zoom={12}
                            markers={[
                                { lat: 30.91, lon: 75.85, popupText: "Tractor (2.5 km)" },
                                { lat: 30.89, lon: 75.87, popupText: "Harvester (5.0 km)" }
                            ]}
                        />
                        <div style={{
                            position: 'absolute',
                            top: '16px',
                            right: '16px',
                            backgroundColor: 'white',
                            padding: '8px',
                            borderRadius: '10px',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                            cursor: 'pointer'
                        }}>
                            <Filter size={20} color="var(--color-primary-green)" />
                        </div>
                    </div>
                    <div style={{
                        padding: '16px 20px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: 'white',
                        borderTop: '1px solid #F0F0F0'
                    }}>
                        <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--color-text-dark)' }}>Show Weather Overlay</span>
                        <div style={{ width: '40px', height: '20px', backgroundColor: '#E0E0E0', borderRadius: '10px', position: 'relative' }}>
                            <div style={{ width: '16px', height: '16px', backgroundColor: 'white', borderRadius: '50%', position: 'absolute', top: '2px', left: '2px' }} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Viewing Near Status Indicator */}
            <div style={{
                backgroundColor: '#E3F2FD',
                color: '#1565C0',
                padding: '10px 20px',
                borderRadius: '30px',
                marginBottom: '32px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.9rem',
                fontWeight: '600'
            }}>
                <MapPin size={16} /> Viewing equipment near you
            </div>

            {/* List Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--color-text-dark)' }}>
                    Available Nearby {loading ? '(Loading...)' : `(${displayEquipment.length})`}
                </h3>
                <button
                    onClick={() => displayEquipment[0] && onSelectEquipment(displayEquipment[0])}
                    style={{
                        backgroundColor: 'var(--color-primary-green)',
                        color: 'white',
                        padding: '10px 24px',
                        borderRadius: '12px',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer'
                    }}>
                    <Tractor size={20} /> Rent Now
                </button>
            </div>

            {/* Equipment List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                {displayEquipment.map((eq) => (
                    <EquipmentCard
                        key={eq.id}
                        image={eq.image}
                        name={eq.name}
                        rating={eq.rating || '4.8'}
                        price={eq.price}
                        distance={eq.distance}
                        owner={eq.owner}
                        onClick={() => onSelectEquipment(eq)}
                    />
                ))}
            </div>

            {/* Active Rentals Lifecycle Controls */}
            {rentals.length > 0 && (
                <div style={{ marginTop: '32px' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--color-text-dark)', marginBottom: '16px' }}>
                        Rental Requests ({rentals.length})
                    </h3>
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {rentals.map((r) => {
                            const statusKey = (r.status || 'requested').toLowerCase();
                            const actions = RENTAL_NEXT_ACTIONS[statusKey] || [];
                            return (
                                <div key={r.rentalId} className="card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                                    <div>
                                        <div style={{ fontWeight: '700' }}>Booking #{r.rentalId} • Listing {r.listingId}</div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                                            Status: <strong style={{ textTransform: 'uppercase' }}>{r.status}</strong> • Total ₹{r.totalCost}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        {actions.map((act) => (
                                            <button
                                                key={act.action}
                                                onClick={() => onRentalTransition(r.rentalId, act.action)}
                                                style={{
                                                    padding: '8px 14px',
                                                    borderRadius: '8px',
                                                    border: 'none',
                                                    backgroundColor: act.color,
                                                    color: 'white',
                                                    fontWeight: '600',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {act.label}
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
    );
};

const EquipmentCard = ({ image, name, rating, price, distance, owner, onClick }) => (
    <SpotlightCard
        onClick={onClick}
        padding="18px"
        borderRadius="18px"
        spotlightColor="rgba(45, 106, 79, 0.08)"
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ width: '140px', height: '96px', borderRadius: '14px', overflow: 'hidden', backgroundColor: 'var(--km-surface-tint)', border: '1px solid var(--km-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <img src={image} style={{ width: '88%', height: '88%', objectFit: 'contain' }} alt={name} />
            </div>
            <div style={{ flex: 1, minWidth: '220px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div>
                        <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--km-ink)' }}>{name}</h4>
                        <p style={{ margin: '4px 0 0 0', color: 'var(--km-ink-secondary)', fontSize: '0.86rem' }}>Owner: {owner}</p>
                    </div>
                    <span className="km-badge km-badge-marigold">
                        <Star size={12} fill="currentColor" /> {rating}
                    </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '14px', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ color: 'var(--km-ink-secondary)', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={15} color="var(--km-neem-700)" /> {distance}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span style={{ fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--km-neem-800)', fontSize: '1.15rem' }}>{price}</span>
                        <button type="button" className="km-btn-primary" style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
                            Rent Now
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </SpotlightCard>
);

export default CollaborativeFarming;
