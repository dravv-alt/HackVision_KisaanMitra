import React, { useState, useEffect } from 'react';
import {
    Menu, User, BarChart, Plus, ArrowRight, Sprout,
    Leaf, Droplets, Tractor, AlertTriangle, ArrowLeft,
    Clock, RefreshCw, AlertCircle, TrendingUp, MoreVertical,
    Home, CheckCircle, Search, Package, X, DollarSign, Minus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import '../styles/global.css';

// --- Unified KisanMitra Design Tokens ("Neem, Kora & Marigold") ---
const COLORS = {
    primary: "#2D6A4F",
    primaryDark: "#1B4332",
    accentOchre: "#D97706",
    accentAlert: "#C2410C",
    bgLight: "#F6F3EC",
    cardBeige: "#EFECE4",
    textMain: "#18221C",
    textSec: "#4E5D53"
};

const Inventory = () => {
    const navigate = useNavigate();
    const farmerId = getActiveFarmerId();
    const [view, setView] = useState('dashboard'); // 'dashboard', 'fertilizers', 'harvest', 'category'
    const [selectedCategory, setSelectedCategory] = useState('Seeds');
    const [inventoryData, setInventoryData] = useState(null);
    const [historyData, setHistoryData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [adjustModal, setAdjustModal] = useState(null); // { mode: 'use' | 'restock', item }
    const [adjustQty, setAdjustQty] = useState('10');
    const [submitting, setSubmitting] = useState(false);

    // Form Stats
    const [addItemForm, setAddItemForm] = useState({ name: '', category: 'Seeds', quantity: '', unit: 'kg', cost_per_unit: '0', notes: '' });

    useEffect(() => {
        fetchInventory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [farmerId]);

    const fetchInventory = async () => {
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await apiFetch(`/inventory/${farmerId}`);
            if (!res.ok) {
                throw new Error(`Inventory fetch failed (${res.status})`);
            }
            const data = await res.json();
            setInventoryData(data);
        } catch (error) {
            console.error("Failed to fetch inventory:", error);
            setErrorMsg("Showing offline preview; live inventory service unavailable.");
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async () => {
        try {
            const res = await apiFetch(`/inventory/${farmerId}/history`);
            if (!res.ok) {
                throw new Error(`History fetch failed (${res.status})`);
            }
            const data = await res.json();
            setHistoryData(Array.isArray(data) ? data : []);
            setShowHistoryModal(true);
        } catch (error) {
            console.error("Failed to fetch history:", error);
            setHistoryData([]);
            setShowHistoryModal(true);
        }
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const payload = {
                farmer_id: farmerId,
                category: addItemForm.category,
                name: addItemForm.name,
                quantity: Number(addItemForm.quantity) || 0,
                unit: addItemForm.unit,
                cost_per_unit: Number(addItemForm.cost_per_unit) || 0,
                notes: addItemForm.notes || ''
            };
            const res = await apiFetch('/inventory/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await res.json();
            if (!res.ok || result.success === false) {
                throw new Error(result.detail || 'Failed to add item');
            }
            setShowAddModal(false);
            setAddItemForm({ name: '', category: 'Seeds', quantity: '', unit: 'kg', cost_per_unit: '0', notes: '' });
            toast.success('Inventory item added!');
            await fetchInventory();
        } catch (error) {
            console.error("Add failed:", error);
            toast.error(error.message || "Failed to add item.");
        } finally {
            setSubmitting(false);
        }
    };

    const openAdjustModal = (mode, item) => {
        setAdjustQty('10');
        setAdjustModal({ mode, item });
    };

    const handleConfirmAdjust = async (e) => {
        e.preventDefault();
        if (!adjustModal?.item) return;
        const itemId = adjustModal.item.item_id || adjustModal.item._id || adjustModal.item.itemId;
        if (!itemId) {
            toast.error("Missing item identifier.");
            return;
        }
        const qty = Number(adjustQty);
        if (!qty || qty <= 0) {
            toast.error("Please enter a valid positive quantity.");
            return;
        }
        setSubmitting(true);
        try {
            const endpoint = adjustModal.mode === 'restock'
                ? `/inventory/restock/${encodeURIComponent(itemId)}`
                : `/inventory/use/${encodeURIComponent(itemId)}`;
            const res = await apiFetch(endpoint, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: qty })
            });
            const result = await res.json();
            if (!res.ok || result.success === false) {
                throw new Error(result.detail || 'Stock update failed');
            }
            toast.success(`Stock ${adjustModal.mode === 'restock' ? 'restocked' : 'updated'}!`);
            setAdjustModal(null);
            await fetchInventory();
        } catch (error) {
            console.error("Stock adjust failed:", error);
            toast.error(error.message || "Failed to update stock.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleOrderNow = (item) => {
        if (item) {
            openAdjustModal('restock', item);
            return;
        }
        setAddItemForm({ name: 'Urea', category: 'Fertilizers', quantity: '10', unit: 'kg', cost_per_unit: '0', notes: 'Reorder from PMKSK' });
        setShowAddModal(true);
    };

    const handleViewDetails = (item) => {
        setSelectedItem(item || { name: "Inventory Item", details: "No extra details available." });
        setShowDetailsModal(true);
    };

    const items = inventoryData?.items || [];
    const stockCards = inventoryData?.stockCards || [];
    const byCategory = (pattern) => items.filter((item) => pattern.test(item.category || ''));
    const seedItems = byCategory(/seed/i);
    const fertilizerItems = byCategory(/fertilizer/i);
    const pesticideItems = byCategory(/pesticide/i);
    const equipmentItems = byCategory(/equipment/i);
    const harvestItemRows = byCategory(/harvest|crop/i);

    const lowStockItems = items.filter((item) => {
        const status = (item.status || '').toLowerCase();
        return status === 'low_stock' || status === 'out_of_stock' || Number(item.quantity) <= 10;
    });
    const criticalHarvestCards = stockCards.filter((card) => {
        const hs = (card.healthStatus || '').toUpperCase();
        return hs === 'CRITICAL' || hs === 'AT_RISK';
    });

    // --- Render Functions ---

    const renderDashboard = () => (
        <div className="fade-in">
            {/* Header / Title Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: COLORS.textMain, margin: 0, lineHeight: 1.2 }}>Inventory</h2>
                        <p style={{ fontSize: '1.1rem', color: COLORS.textSec, marginTop: '8px' }}>Manage seeds, fertilizers, crops, and farm equipment.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={fetchHistory} style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            padding: '12px 24px', borderRadius: '12px',
                            backgroundColor: COLORS.cardBeige, color: COLORS.textMain,
                            border: `1px solid #E5E0D5`, fontWeight: 'bold',
                            cursor: 'pointer'
                        }}>
                            <BarChart size={20} /> View History
                        </button>
                        <button onClick={() => setShowAddModal(true)} style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            padding: '12px 24px', borderRadius: '12px',
                            backgroundColor: COLORS.primary, color: 'white',
                            border: 'none', fontWeight: 'bold', boxShadow: '0 4px 14px rgba(143, 168, 146, 0.4)',
                            cursor: 'pointer'
                        }}>
                            <Plus size={20} /> Add Item
                        </button>
                    </div>
                </div>

                {/* Categories Scroll */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: COLORS.textSec, textTransform: 'uppercase', letterSpacing: '1px' }}>Categories</h3>
                        <span style={{ fontSize: '0.9rem', color: COLORS.textSec, display: 'flex', alignItems: 'center', gap: '4px' }}>Scroll <ArrowRight size={14} /></span>
                    </div>
                    <div style={{ display: 'flex', gap: '24px', overflowX: 'auto', paddingBottom: '16px' }} className="hide-scrollbar">

                        {/* Seeds */}
                        <CategoryCard
                            title="Seeds"
                            count={String(inventoryData ? seedItems.length : 12)}
                            unit="varieties"
                            icon={Sprout}
                            color="#E8F5E9"
                            iconColor="#2E7D32"
                            status={seedItems.some(i => i.status === 'low_stock') ? "Low Stock" : "In Stock"}
                            statusColor={seedItems.some(i => i.status === 'low_stock') ? "red" : "green"}
                            isAlert={seedItems.some(i => i.status === 'low_stock')}
                            onClick={() => { setSelectedCategory('Seeds'); setView('category'); }}
                        />

                        {/* Fertilizers */}
                        <CategoryCard
                            title="Fertilizers"
                            count={String(inventoryData ? fertilizerItems.length : 4)}
                            unit="types"
                            icon={Leaf}
                            color="#FFF3E0"
                            iconColor="#EF6C00"
                            status={fertilizerItems.some(i => i.status === 'low_stock' || i.status === 'out_of_stock') ? "Low Stock" : "Sufficient"}
                            statusColor={fertilizerItems.some(i => i.status === 'low_stock' || i.status === 'out_of_stock') ? "red" : "green"}
                            isAlert={fertilizerItems.some(i => i.status === 'low_stock' || i.status === 'out_of_stock')}
                            onClick={() => setView('fertilizers')}
                        />

                        {/* Pesticides */}
                        <CategoryCard
                            title="Pesticides"
                            count={String(inventoryData ? pesticideItems.length : 6)}
                            unit="items"
                            icon={Droplets}
                            color="#E3F2FD"
                            iconColor="#1565C0"
                            status={pesticideItems.some(i => i.status === 'low_stock') ? "Low Stock" : "Sufficient"}
                            statusColor={pesticideItems.some(i => i.status === 'low_stock') ? "red" : "blue"}
                            isAlert={pesticideItems.some(i => i.status === 'low_stock')}
                            onClick={() => { setSelectedCategory('Pesticides'); setView('category'); }}
                        />

                        {/* Harvested Crops */}
                        <CategoryCard
                            title="Harvested Crops"
                            count={String(inventoryData ? (stockCards.length || harvestItemRows.length) : 3)}
                            unit="lots"
                            icon={Sprout}
                            color="#FEF3C7"
                            iconColor="#F57F17"
                            status={criticalHarvestCards.length > 0 ? "At Risk" : "Stored"}
                            statusColor={criticalHarvestCards.length > 0 ? "red" : "yellow"}
                            isAlert={criticalHarvestCards.length > 0}
                            onClick={() => setView('harvest')}
                        />

                        {/* Equipment */}
                        <CategoryCard
                            title="Equipment"
                            count={String(inventoryData ? equipmentItems.length : 3)}
                            unit="machines"
                            icon={Tractor}
                            color="#F5F5F5"
                            iconColor="#616161"
                            status="Operational"
                            statusColor="gray"
                            onClick={() => { setSelectedCategory('Equipment'); setView('category'); }}
                        />
                    </div>
                </div>

                {errorMsg && (
                    <div style={{ padding: '10px 14px', borderRadius: '10px', backgroundColor: '#FEF3C7', color: '#8D6E63', fontSize: '0.9rem' }}>
                        {errorMsg}
                    </div>
                )}

                {/* Critical Alerts */}
                <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: COLORS.textMain, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertTriangle color={COLORS.accentAlert} /> Critical Alerts
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px' }}>
                        {inventoryData ? (
                            <>
                                {lowStockItems.map((item) => (
                                    <div key={item.item_id || item._id} style={{ backgroundColor: '#FFEBEE', borderRadius: '16px', padding: '24px', border: '1px solid #FFCDD2', position: 'relative', overflow: 'hidden' }}>
                                        <AlertCircle size={100} color="#D32F2F" style={{ position: 'absolute', right: '-20px', top: '-20px', opacity: 0.1 }} />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                            <div style={{ padding: '8px', backgroundColor: 'white', borderRadius: '8px' }}>
                                                <AlertTriangle size={20} color="#D32F2F" />
                                            </div>
                                            <span style={{ color: '#C62828', fontWeight: 'bold', fontSize: '0.8rem', textTransform: 'uppercase' }}>Stock Alert</span>
                                        </div>
                                        <h4 style={{ fontSize: '1.5rem', fontWeight: '900', color: COLORS.textMain, marginBottom: '8px' }}>Low {item.name} Stock</h4>
                                        <p style={{ fontSize: '1rem', color: COLORS.textMain, marginBottom: '24px', lineHeight: 1.5 }}>
                                            Current stock is <strong style={{ color: '#D32F2F' }}>{item.quantity} {item.unit || 'kg'}</strong> ({item.status}). Restock recommended.
                                        </p>
                                        <button onClick={() => handleOrderNow(item)} style={{ backgroundColor: '#D32F2F', color: 'white', padding: '12px 24px', borderRadius: '12px', border: 'none', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                            Restock Now <ArrowRight size={18} />
                                        </button>
                                    </div>
                                ))}
                                {criticalHarvestCards.map((card) => (
                                    <div key={card.itemId || card._id} style={{ backgroundColor: '#FEF3C7', borderRadius: '16px', padding: '24px', border: '1px solid #FDE68A', position: 'relative', overflow: 'hidden' }}>
                                        <Droplets size={100} color="#F57F17" style={{ position: 'absolute', right: '-20px', top: '-20px', opacity: 0.1 }} />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                            <div style={{ padding: '8px', backgroundColor: 'white', borderRadius: '8px' }}>
                                                <TrendingUp size={20} color="#F57F17" />
                                            </div>
                                            <span style={{ color: '#EF6C00', fontWeight: 'bold', fontSize: '0.8rem', textTransform: 'uppercase' }}>Quality Risk</span>
                                        </div>
                                        <h4 style={{ fontSize: '1.5rem', fontWeight: '900', color: COLORS.textMain, marginBottom: '8px' }}>Stored {card.cropName} ({card.healthStatus})</h4>
                                        <p style={{ fontSize: '1rem', color: COLORS.textMain, marginBottom: '24px', lineHeight: 1.5 }}>
                                            Stored in <strong style={{ color: '#E65100' }}>{card.storageLocation}</strong> ({card.quantityKg} kg). Shelf life: {card.shelfLifeDays ?? 'N/A'} days.
                                        </p>
                                        <button onClick={() => handleViewDetails({ name: `${card.cropName} (${card.storageLocation})`, details: `Status: ${card.healthStatus}. Stage: ${card.stage}. Quantity: ${card.quantityKg} kg.` })} style={{ backgroundColor: 'white', color: '#EF6C00', padding: '12px 24px', borderRadius: '12px', border: '2px solid #FFE082', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                            View Details <ArrowRight size={18} />
                                        </button>
                                    </div>
                                ))}
                                {lowStockItems.length === 0 && criticalHarvestCards.length === 0 && (
                                    <div style={{ backgroundColor: '#E8F5E9', borderRadius: '16px', padding: '24px', border: '1px solid #C8E6C9' }}>
                                        <h4 style={{ margin: '0 0 8px 0', color: COLORS.primaryDark }}>All Stock Healthy</h4>
                                        <p style={{ margin: 0, color: COLORS.textSec }}>No low-stock inputs or critical spoilage alerts right now.</p>
                                    </div>
                                )}
                            </>
                        ) : !loading && (
                            <>
                                {/* Offline fallback preview cards */}
                                <div style={{ backgroundColor: '#FFEBEE', borderRadius: '16px', padding: '24px', border: '1px solid #FFCDD2', position: 'relative', overflow: 'hidden' }}>
                                    <AlertCircle size={100} color="#D32F2F" style={{ position: 'absolute', right: '-20px', top: '-20px', opacity: 0.1 }} />
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                        <div style={{ padding: '8px', backgroundColor: 'white', borderRadius: '8px' }}>
                                            <AlertTriangle size={20} color="#D32F2F" />
                                        </div>
                                        <span style={{ color: '#C62828', fontWeight: 'bold', fontSize: '0.8rem', textTransform: 'uppercase' }}>Stock Alert</span>
                                    </div>
                                    <h4 style={{ fontSize: '1.5rem', fontWeight: '900', color: COLORS.textMain, marginBottom: '8px' }}>Low Urea Stock</h4>
                                    <p style={{ fontSize: '1rem', color: COLORS.textMain, marginBottom: '24px', lineHeight: 1.5 }}>
                                        Offline preview: Urea stock needs replenishment before next sowing cycle.
                                    </p>
                                    <button onClick={() => handleOrderNow(null)} style={{ backgroundColor: '#D32F2F', color: 'white', padding: '12px 24px', borderRadius: '12px', border: 'none', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                        Order Now <ArrowRight size={18} />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    const renderCategoryList = (title, subtitle, categoryItems) => (
        <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button onClick={() => setView('dashboard')} style={{ width: '40px', height: '40px', borderRadius: '50%', border: `1px solid ${COLORS.accentOchre}`, backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <ArrowLeft size={20} color={COLORS.textSec} />
                    </button>
                    <div>
                        <h2 style={{ fontSize: '2rem', fontWeight: '900', color: COLORS.textMain, margin: 0 }}>{title}</h2>
                        <p style={{ color: COLORS.textSec }}>{subtitle}</p>
                    </div>
                </div>
                <button onClick={() => { setAddItemForm({ ...addItemForm, category: title }); setShowAddModal(true); }} style={{ backgroundColor: COLORS.primary, color: 'white', padding: '10px 20px', borderRadius: '8px', border: 'none', fontWeight: 'bold', display: 'flex', gap: '8px', cursor: 'pointer' }}>
                    <Plus size={18} /> Add {title}
                </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {categoryItems.length > 0 ? categoryItems.map((item) => (
                    <FertilizerItem
                        key={item.item_id || item._id}
                        name={item.name}
                        qty={item.quantity}
                        unit={item.unit || 'kg'}
                        status={(item.status || 'available').replace('_', ' ')}
                        lastUsed={item.expiry_date || 'Tracked in DB'}
                        icon={title === 'Fertilizers' ? Leaf : title === 'Pesticides' ? Droplets : title === 'Equipment' ? Tractor : Sprout}
                        colorTheme={item.status === 'low_stock' || item.status === 'out_of_stock' ? 'amber' : 'green'}
                        onUse={() => openAdjustModal('use', item)}
                        onAdd={() => openAdjustModal('restock', item)}
                    />
                )) : (
                    <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', border: '1px solid #E5E0D5', textAlign: 'center', color: COLORS.textSec }}>
                        No {title.toLowerCase()} recorded yet. Click "Add {title}" to add your first stock item.
                    </div>
                )}
            </div>
        </div>
    );

    const renderFertilizers = () => renderCategoryList('Fertilizers', 'Inventory Management & Usage Tracking', fertilizerItems);

    const renderHarvest = () => (
        <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button onClick={() => setView('dashboard')} style={{ width: '40px', height: '40px', borderRadius: '50%', border: `1px solid ${COLORS.accentOchre}`, backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <ArrowLeft size={20} color={COLORS.textSec} />
                    </button>
                    <div>
                        <h2 style={{ fontSize: '2rem', fontWeight: '900', color: COLORS.textMain, margin: 0 }}>Harvest Storage</h2>
                        <p style={{ color: COLORS.textSec }}>Track stored crops & spoilage risks</p>
                    </div>
                </div>
                <button onClick={() => { setAddItemForm({ ...addItemForm, category: 'Harvested Crop', unit: 'Quintal' }); setShowAddModal(true); }} style={{ backgroundColor: COLORS.primary, color: 'white', padding: '10px 20px', borderRadius: '8px', border: 'none', fontWeight: 'bold', display: 'flex', gap: '8px', cursor: 'pointer' }}>
                    <Plus size={18} /> Add Harvest
                </button>
            </div>

            {/* AI Insight Card */}
            <div style={{
                background: `linear-gradient(to right, #F0F7F4, #E8F3EB)`,
                borderRadius: '16px', padding: '32px', border: `1px solid rgba(143, 168, 146, 0.3)`,
                marginBottom: '40px', position: 'relative', overflow: 'hidden'
            }}>
                <div style={{ display: 'flex', gap: '24px', position: 'relative', zIndex: 1 }}>
                    <div style={{ width: '48px', height: '48px', backgroundColor: COLORS.primary, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <TrendingUp size={24} color="white" />
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: COLORS.primaryDark }}>Post-Harvest Insight</span>
                            <span style={{ fontSize: '0.75rem', color: COLORS.textSec }}>• Market & storage advisory</span>
                        </div>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '8px', color: COLORS.textMain }}>
                            {criticalHarvestCards.length > 0
                                ? `Prioritize selling ${criticalHarvestCards[0].cropName} (${criticalHarvestCards[0].quantityKg} kg)`
                                : 'Check mandi trends before selling stored crops'}
                        </h3>
                        <p style={{ fontSize: '1.1rem', color: COLORS.textSec, lineHeight: 1.6, marginBottom: '24px', maxWidth: '800px' }}>
                            Compare cold-storage costs against live mandi forecasts in the Post-Harvest Decision Planner.
                        </p>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button onClick={() => navigate('/farm-management/post-harvest')} style={{ backgroundColor: 'white', border: `1px solid ${COLORS.primary}`, padding: '10px 20px', borderRadius: '20px', color: COLORS.textMain, fontWeight: '600', cursor: 'pointer' }}>Open Market Guide</button>
                            <button onClick={() => setView('dashboard')} style={{ backgroundColor: 'rgba(143, 168, 146, 0.2)', border: 'none', padding: '10px 20px', borderRadius: '20px', color: COLORS.primaryDark, fontWeight: '600', cursor: 'pointer' }}>Back to Summary</button>
                        </div>
                    </div>
                </div>
            </div>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', color: COLORS.textMain }}>
                <Package size={24} /> Current Stored Harvest
            </h3>

            {/* Harvest Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                {stockCards.length > 0 ? stockCards.map((card) => {
                    const hs = (card.healthStatus || 'HEALTHY').toUpperCase();
                    const risk = hs === 'CRITICAL' ? 'High' : hs === 'AT_RISK' ? 'Medium' : 'Low';
                    const riskLevel = hs === 'CRITICAL' ? 85 : hs === 'AT_RISK' ? 50 : 15;
                    const riskColor = hs === 'CRITICAL' ? COLORS.accentAlert : hs === 'AT_RISK' ? COLORS.accentOchre : COLORS.primary;
                    const quintals = ((Number(card.quantityKg) || 0) / 100).toFixed(1);
                    return (
                        <HarvestItem
                            key={card.itemId || card._id}
                            crop={card.cropName}
                            harvestDate={card.stage || 'Stored'}
                            qty={quintals}
                            location={card.storageLocation || 'Farm Store'}
                            risk={risk}
                            riskLevel={riskLevel}
                            riskColor={riskColor}
                            statusText={card.shelfLifeDays != null ? `Shelf life: ${card.shelfLifeDays} days` : hs}
                            onDetails={() => handleViewDetails({
                                name: `${card.cropName} (${card.storageLocation})`,
                                details: `Quantity: ${card.quantityKg} kg. Status: ${card.healthStatus}. Stage: ${card.stage}.`,
                                item: { item_id: card.itemId || card._id, name: card.cropName, unit: 'kg' }
                            })}
                            onSell={() => navigate('/farm-management/post-harvest')}
                        />
                    );
                }) : harvestItemRows.length > 0 ? harvestItemRows.map((item) => (
                    <HarvestItem
                        key={item.item_id || item._id}
                        crop={item.name}
                        harvestDate={item.status || 'Stored'}
                        qty={item.quantity}
                        location="Inventory"
                        risk="Low"
                        riskLevel={20}
                        riskColor={COLORS.primary}
                        statusText={item.notes || `${item.quantity} ${item.unit || 'kg'}`}
                        onDetails={() => handleViewDetails({
                            name: item.name,
                            details: `${item.quantity} ${item.unit || 'kg'}. ${item.notes || ''}`,
                            item
                        })}
                        onSell={() => openAdjustModal('use', item)}
                    />
                )) : (
                    <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', border: '1px solid #E5E0D5', gridColumn: '1 / -1', textAlign: 'center', color: COLORS.textSec }}>
                        No stored harvest items recorded yet.
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div style={{ paddingBottom: '80px', maxWidth: '1200px', margin: '0 auto' }}>
            {view === 'dashboard' && renderDashboard()}
            {view === 'fertilizers' && renderFertilizers()}
            {view === 'harvest' && renderHarvest()}
            {view === 'category' && renderCategoryList(
                selectedCategory,
                `${selectedCategory} stock & usage tracking`,
                selectedCategory === 'Seeds' ? seedItems : selectedCategory === 'Pesticides' ? pesticideItems : equipmentItems
            )}

            {/* --- MODALS --- */}

            {/* Add Item Modal */}
            {showAddModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="modal-content" style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', width: '90%', maxWidth: '500px', position: 'relative' }}>
                        <button onClick={() => setShowAddModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={24} /></button>
                        <h2 style={{ marginTop: 0, color: COLORS.textMain }}>Add Inventory Item</h2>
                        <form onSubmit={handleAddItem} style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '24px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Category</label>
                                <select
                                    value={addItemForm.category}
                                    onChange={(e) => setAddItemForm({ ...addItemForm, category: e.target.value })}
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: `1px solid ${COLORS.textSec}`, fontSize: '1rem' }}
                                >
                                    <option>Seeds</option>
                                    <option>Fertilizers</option>
                                    <option>Pesticides</option>
                                    <option>Equipment</option>
                                    <option>Harvested Crop</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Item Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Wheat Seeds (Sharbati)"
                                    value={addItemForm.name}
                                    onChange={(e) => setAddItemForm({ ...addItemForm, name: e.target.value })}
                                    required
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: `1px solid ${COLORS.textSec}`, fontSize: '1rem' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '16px' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Quantity</label>
                                    <input
                                        type="number"
                                        placeholder="0.0"
                                        value={addItemForm.quantity}
                                        onChange={(e) => setAddItemForm({ ...addItemForm, quantity: e.target.value })}
                                        required
                                        style={{ width: '100%', padding: '12px', borderRadius: '8px', border: `1px solid ${COLORS.textSec}`, fontSize: '1rem' }}
                                    />
                                </div>
                                <div style={{ width: '100px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Unit</label>
                                    <select
                                        value={addItemForm.unit}
                                        onChange={(e) => setAddItemForm({ ...addItemForm, unit: e.target.value })}
                                        style={{ width: '100%', padding: '12px', borderRadius: '8px', border: `1px solid ${COLORS.textSec}`, fontSize: '1rem' }}
                                    >
                                        <option>kg</option>
                                        <option>L</option>
                                        <option>Quintal</option>
                                        <option>Units</option>
                                    </select>
                                </div>
                            </div>
                            <button type="submit" disabled={submitting} style={{ marginTop: '16px', backgroundColor: COLORS.primary, color: 'white', padding: '14px', borderRadius: '12px', border: 'none', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer' }}>
                                {submitting ? 'Saving...' : 'Add to Inventory'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Adjust Stock Modal (Use / Restock) */}
            {adjustModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="modal-content" style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', width: '90%', maxWidth: '420px', position: 'relative' }}>
                        <button onClick={() => setAdjustModal(null)} style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={24} /></button>
                        <h2 style={{ marginTop: 0, color: COLORS.textMain }}>
                            {adjustModal.mode === 'restock' ? 'Restock Item' : 'Record Usage'}
                        </h2>
                        <p style={{ color: COLORS.textSec, marginBottom: '16px' }}>
                            {adjustModal.item?.name} ({adjustModal.item?.unit || 'kg'})
                        </p>
                        <form onSubmit={handleConfirmAdjust} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Quantity</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="any"
                                    value={adjustQty}
                                    onChange={(e) => setAdjustQty(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: `1px solid ${COLORS.textSec}`, fontSize: '1rem' }}
                                />
                            </div>
                            <button type="submit" disabled={submitting} style={{ backgroundColor: COLORS.primary, color: 'white', padding: '12px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>
                                {submitting ? 'Updating...' : adjustModal.mode === 'restock' ? 'Confirm Restock' : 'Confirm Usage'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* History Modal */}
            {showHistoryModal && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="modal-content" style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto', position: 'relative' }}>
                        <button onClick={() => setShowHistoryModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={24} /></button>
                        <h2 style={{ marginTop: 0, color: COLORS.textMain, display: 'flex', alignItems: 'center', gap: '12px' }}><Clock /> Inventory History</h2>

                        <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {historyData.map((item, idx) => {
                                const Icon = (item.rawAction === 'ADD' || item.action === 'Added' || item.icon === 'Plus') ? Plus : Minus;
                                return (
                                    <div key={item.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', border: '1px solid #eee', borderRadius: '12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            <div style={{ padding: '10px', backgroundColor: COLORS.bgLight, borderRadius: '50%' }}>
                                                <Icon size={20} color={COLORS.textSec} />
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 'bold' }}>{item.action} {item.qty} of {item.item}</div>
                                                <div style={{ fontSize: '0.8rem', color: COLORS.textSec }}>{item.date}</div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {historyData.length === 0 && <p style={{ textAlign: 'center', color: '#888' }}>No history available.</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Details Modal */}
            {showDetailsModal && selectedItem && (
                <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="modal-content" style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', width: '90%', maxWidth: '500px', position: 'relative' }}>
                        <button onClick={() => setShowDetailsModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: 'transparent', cursor: 'pointer' }}><X size={24} /></button>
                        <h2 style={{ marginTop: 0, color: COLORS.textMain }}>{selectedItem.name}</h2>
                        <div style={{ padding: '16px', backgroundColor: COLORS.bgLight, borderRadius: '12px', marginTop: '16px', lineHeight: '1.6' }}>
                            {selectedItem.details}
                        </div>
                        <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
                            <button onClick={() => setShowDetailsModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc', background: 'white', cursor: 'pointer' }}>Close</button>
                            {selectedItem.item ? (
                                <button onClick={() => { const it = selectedItem.item; setShowDetailsModal(false); openAdjustModal('restock', it); }} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: COLORS.primary, color: 'white', fontWeight: 'bold', cursor: 'pointer' }}>Restock</button>
                            ) : (
                                <button onClick={() => { setShowDetailsModal(false); navigate('/farm-management/post-harvest'); }} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: COLORS.primary, color: 'white', fontWeight: 'bold', cursor: 'pointer' }}>Post-Harvest Plan</button>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

// --- Helper Components ---

const CategoryCard = ({ title, count, unit, icon, color, iconColor, status, statusColor, isAlert, onClick }) => {
    const IconComp = icon;
    return (
    <div onClick={onClick} className="hover-scale" style={{
        minWidth: '260px',
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '24px',
        border: isAlert ? `2px solid ${COLORS.accentAlert}` : '1px solid #E5E0D5',
        cursor: 'pointer',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        transition: 'transform 0.2s',
        scrollSnapAlign: 'start'
    }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: color }}>
                <IconComp size={32} color={iconColor} />
            </div>
            <span style={{
                fontSize: '0.75rem', fontWeight: 'bold',
                backgroundColor: statusColor === 'red' ? '#FFEBEE' : statusColor === 'green' ? '#E8F5E9' : statusColor === 'yellow' ? '#FEF3C7' : '#F5F5F5',
                color: statusColor === 'red' ? '#C62828' : statusColor === 'green' ? '#2E7D32' : statusColor === 'yellow' ? '#F57F17' : '#616161',
                padding: '4px 8px', borderRadius: '12px'
            }}>
                {status}
            </span>
        </div>
        <h4 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: COLORS.textMain, margin: '0 0 4px 0' }}>{title}</h4>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '2rem', fontWeight: '900', color: COLORS.textMain }}>{count}</span>
            <span style={{ color: COLORS.textSec, fontWeight: '500' }}>{unit}</span>
        </div>
    </div>
    );
};

const FertilizerItem = ({ name, qty, unit, status, lastUsed, icon, colorTheme, onUse, onAdd }) => {
    const IconComp = icon;
    let badgeBg = '#E8F5E9', badgeText = '#2E7D32';
    if (colorTheme === 'amber') { badgeBg = '#FEF3C7'; badgeText = '#EF6C00'; }

    return (
        <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #E5E0D5', display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '16px', backgroundColor: COLORS.cardBeige, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconComp size={32} color={COLORS.textSec} />
            </div>
            <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '1.5rem', fontWeight: '900', margin: 0, color: COLORS.textMain }}>{name}</h3>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 'bold', padding: '4px 8px', borderRadius: '12px', backgroundColor: badgeBg, color: badgeText, textTransform: 'uppercase' }}>
                        {status}
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: '1.5rem', fontWeight: '900', color: COLORS.textMain }}>{qty} <span style={{ fontSize: '1rem', color: COLORS.textSec, fontWeight: 'normal' }}>{unit}</span></span>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSec, display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: COLORS.bgLight, padding: '4px 8px', borderRadius: '4px', border: '1px solid #E5E0D5' }}>
                        <Clock size={14} /> Status: {lastUsed}
                    </span>
                </div>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={onUse} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: 'rgba(143, 168, 146, 0.1)', color: COLORS.primaryDark, fontWeight: 'bold', border: 'none', cursor: 'pointer' }}>Used</button>
                <button onClick={onAdd} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: COLORS.primary, color: 'white', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}>Add</button>
            </div>
        </div>
    );
};

const HarvestItem = ({ crop, harvestDate, qty, location, risk, riskLevel, riskColor, statusText, onDetails, onSell }) => (
    <div className="hover-scale" style={{ backgroundColor: 'white', borderRadius: '16px', padding: '24px', border: '1px solid #E5E0D5', position: 'relative', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'transform 0.2s', cursor: 'pointer' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: COLORS.bgLight, border: '1px solid #E5E0D5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sprout size={24} color={COLORS.accentOchre} />
                </div>
                <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 'bold', margin: 0, color: COLORS.textMain }}>{crop}</h4>
                    <span style={{ fontSize: '0.75rem', color: COLORS.textSec, backgroundColor: COLORS.bgLight, padding: '2px 6px', borderRadius: '4px' }}>Harvested: {harvestDate}</span>
                </div>
            </div>
            <MoreVertical size={20} color={COLORS.textSec} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px dashed #E5E0D5', paddingBottom: '12px', marginBottom: '12px' }}>
            <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: COLORS.textSec, textTransform: 'uppercase' }}>Quantity</div>
                <div style={{ fontSize: '1.5rem', fontWeight: '900', color: COLORS.textMain }}>{qty} <span style={{ fontSize: '0.9rem', color: COLORS.textSec, fontWeight: 'medium' }}>Quintals</span></div>
            </div>
            <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: COLORS.textSec, textTransform: 'uppercase' }}>Location</div>
                <div style={{ fontSize: '0.9rem', fontWeight: '500', color: COLORS.textMain, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Home size={14} /> {location}
                </div>
            </div>
        </div>

        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: COLORS.textSec }}>Spoilage Risk</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: riskColor }}>{risk} Risk</span>
            </div>
            <div style={{ width: '100%', height: '10px', backgroundColor: '#F5F5F5', borderRadius: '5px', overflow: 'hidden', marginBottom: '6px' }}>
                <div style={{ width: `${riskLevel}%`, height: '100%', backgroundColor: riskColor }}></div>
            </div>
            <p style={{ fontSize: '0.7rem', color: COLORS.textSec }}>{statusText}</p>
        </div>

        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #E5E0D5', display: 'flex', gap: '12px' }}>
            <button onClick={onDetails} style={{ flex: 1, padding: '8px', fontSize: '0.85rem', fontWeight: 'bold', color: COLORS.primaryDark, backgroundColor: 'rgba(143, 168, 146, 0.1)', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Details</button>
            <button onClick={onSell} style={{ flex: 1, padding: '8px', fontSize: '0.85rem', fontWeight: 'bold', color: COLORS.textMain, backgroundColor: COLORS.cardBeige, border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Sell</button>
        </div>
    </div>
);

const Beaker = ({ size }) => <div style={{ width: size, height: size, fontSize: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🧪</div>;

export default Inventory;
