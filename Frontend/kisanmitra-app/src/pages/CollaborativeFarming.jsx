import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Tractor,
    Users,
    MapPin,
    Filter,
    Star,
    Layers,
    Mic,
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
import { apiFetch } from '../utils/apiClient';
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
    const navigate = useNavigate();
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
            alert('Booking Confirmed! Request recorded.');
        } catch (err) {
            alert(err.message || 'Booking failed');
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
            await fetchMarketplace();
        } catch (err) {
            alert(err.message || 'Action failed');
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
            await fetchMarketplace();
            setPoolingStage('dashboard');
        } catch (err) {
            alert(err.message || 'Failed to join pool');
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
            await fetchMarketplace();
        } catch (err) {
            alert(err.message || 'Failed to advance stage');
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

                        <div style={{
                            display: 'flex',
                            width: 'fit-content',
                            backgroundColor: '#EAEAEA',
                            borderRadius: '12px',
                            padding: '4px',
                            marginBottom: '32px'
                        }}>
                            <button
                                onClick={() => setActiveTab('equipment')}
                                style={{
                                    padding: '10px 30px',
                                    borderRadius: '10px',
                                    backgroundColor: activeTab === 'equipment' ? 'white' : 'transparent',
                                    color: activeTab === 'equipment' ? 'var(--color-primary-green)' : 'var(--color-text-muted)',
                                    fontWeight: '600',
                                    boxShadow: activeTab === 'equipment' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                            >
                                <Tractor size={18} /> Equipment Rental
                            </button>
                            <button
                                onClick={() => setActiveTab('land')}
                                style={{
                                    padding: '10px 30px',
                                    borderRadius: '10px',
                                    backgroundColor: activeTab === 'land' ? 'white' : 'transparent',
                                    color: activeTab === 'land' ? 'var(--color-primary-green)' : 'var(--color-text-muted)',
                                    fontWeight: '600',
                                    boxShadow: activeTab === 'land' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                            >
                                <Users size={18} /> Land Pooling
                            </button>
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

            {/* FLOATING VOICE ASSIST */}
            <div
                onClick={() => navigate('/voice')}
                style={{
                    position: 'fixed',
                    bottom: '30px',
                    right: '30px',
                    backgroundColor: 'var(--color-primary-green)',
                    color: 'white',
                    padding: '14px 24px',
                    borderRadius: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 20px rgba(76, 175, 80, 0.3)',
                    cursor: 'pointer',
                    zIndex: 1000
                }}>
                <Mic size={20} />
                <span style={{ fontWeight: '600' }}>Voice Assist</span>
            </div>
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
        ? equipmentList.map((eq, i) => ({
            ...eq,
            id: eq.listingId || `eq-${i}`,
            image: getEquipmentAsset(`${eq.category || ''} ${eq.name || ''}`),
            price: `₹${eq.ratePerDay}/${eq.unit || 'day'}`,
            distance: `${eq.distanceKm ?? 3.0} km`,
            rating: '4.8',
            owner: eq.ownerId || 'Verified Member'
        }))
        : FALLBACK_EQUIPMENT;

    return (
        <div>
            {/* Hero & Map Grid - RESTORED TO PROPER DESIGN */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: '1.8fr 1fr',
                gap: '24px',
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
    <div
        onClick={onClick}
        style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            cursor: 'pointer',
            transition: 'transform 0.2s ease',
            border: '1px solid transparent'
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'var(--color-primary-green)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'transparent'; }}
    >
        <div style={{ width: '150px', height: '100px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#F8F9F3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img src={image} style={{ width: '90%', height: '90%', objectFit: 'contain' }} alt={name} />
        </div>
        <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h4 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--color-text-dark)' }}>{name}</h4>
                    <p style={{ margin: '4px 0 0 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Owned by: {owner}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FBC02D', fontWeight: 'bold' }}>
                    <Star size={18} fill="#FBC02D" /> {rating}
                </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', alignItems: 'center' }}>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={16} color="var(--color-primary-green)" /> {distance} away
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontWeight: 'bold', color: 'var(--color-primary-green)', fontSize: '1.2rem' }}>{price}</span>
                    <button style={{
                        padding: '8px 20px',
                        backgroundColor: 'var(--color-primary-green)',
                        color: 'white',
                        borderRadius: '8px',
                        fontWeight: 'bold',
                        fontSize: '0.9rem',
                        border: 'none'
                    }}>
                        Rent Now
                    </button>
                </div>
            </div>
        </div>
    </div>
);

export default CollaborativeFarming;
