import React, { useState, useEffect } from 'react';
import { Plus, Minus, History, X } from 'lucide-react';
import { toast } from 'sonner';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { apiFetch, getActiveFarmerId } from '../utils/apiClient';
import ContourDivider from '../components/krishi/ContourDivider';
import CycleTicks from '../components/krishi/CycleTicks';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { useLanguage } from '../context/LanguageContext';
import { localizeCrop, localizeStatus } from '../utils/formatters';

const Inventory = () => {
    const { t, language } = useLanguage();
    const farmerId = getActiveFarmerId();
    const categoryTabs = [
        { id: 'All', label: t('invTabAll') },
        { id: 'Seeds', label: t('invTabSeeds') },
        { id: 'Fertilizers', label: t('invTabFert') },
        { id: 'Pesticides', label: t('invTabPest') },
        { id: 'Equipment', label: t('invTabEquip') },
        { id: 'Harvest', label: t('invTabHarvest') },
    ];
    const [activeCategory, setActiveCategory] = useState('All');
    const [inventoryData, setInventoryData] = useState(null);
    const [historyData, setHistoryData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    const [showAddModal, setShowAddModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [adjustModal, setAdjustModal] = useState(null);
    const [adjustQty, setAdjustQty] = useState('10');
    const [submitting, setSubmitting] = useState(false);
    const [addItemForm, setAddItemForm] = useState({ name: '', category: 'Seeds', quantity: '', unit: 'kg', cost_per_unit: '0', notes: '' });

    const fetchInventory = async () => {
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await apiFetch(`/inventory/${farmerId}`);
            if (!res.ok) throw new Error(`Inventory fetch failed (${res.status})`);
            const data = await res.json();
            setInventoryData(data);
        } catch (error) {
            console.error('Failed to fetch inventory:', error);
            setErrorMsg('Live inventory service unavailable.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInventory();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [farmerId]);

    const fetchHistory = async () => {
        try {
            const res = await apiFetch(`/inventory/${farmerId}/history`);
            const data = res.ok ? await res.json() : [];
            setHistoryData(Array.isArray(data) ? data : []);
        } catch {
            setHistoryData([]);
        }
        setShowHistoryModal(true);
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
                notes: addItemForm.notes || '',
            };
            const res = await apiFetch('/inventory/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (!res.ok || result.success === false) throw new Error(result.detail || 'Failed to add item');
            setShowAddModal(false);
            setAddItemForm({ name: '', category: 'Seeds', quantity: '', unit: 'kg', cost_per_unit: '0', notes: '' });
            toast.success('Inventory item added');
            await fetchInventory();
        } catch (error) {
            toast.error(error.message || 'Failed to add item.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmAdjust = async (e) => {
        e.preventDefault();
        if (!adjustModal?.item) return;
        const itemId = adjustModal.item.item_id || adjustModal.item._id || adjustModal.item.itemId;
        const qty = Number(adjustQty);
        if (!itemId || !qty || qty <= 0) {
            toast.error('Enter a valid positive quantity.');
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
                body: JSON.stringify({ quantity: qty }),
            });
            const result = await res.json();
            if (!res.ok || result.success === false) throw new Error(result.detail || 'Stock update failed');
            toast.success(`Stock ${adjustModal.mode === 'restock' ? 'restocked' : 'updated'}`);
            setAdjustModal(null);
            await fetchInventory();
        } catch (error) {
            toast.error(error.message || 'Failed to update stock.');
        } finally {
            setSubmitting(false);
        }
    };

    const items = inventoryData?.items || [];
    const stockCards = inventoryData?.stockCards || [];
    const filteredItems = items.filter((item) => {
        if (activeCategory === 'All') return true;
        const cat = String(item.category || '').toLowerCase();
        if (activeCategory === 'Harvest') return /harvest|crop/.test(cat);
        return cat.includes(activeCategory.toLowerCase().slice(0, -1));
    });

    const lowCount = items.filter((item) => {
        const s = String(item.status || '').toLowerCase();
        return s === 'low_stock' || s === 'out_of_stock' || Number(item.quantity) <= 10;
    }).length;

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                            {t('invTitle')}
                        </h1>
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                            <span className="km-num" style={{ fontSize: '0.82rem' }}>{items.length}</span> {t('invTracked')}
                            {lowCount > 0 && <> · <strong style={{ color: 'var(--km-clay-700)' }}>{lowCount} {t('invLowStock')}</strong></>}
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button type="button" className="km-btn-secondary" onClick={fetchHistory}>
                            <History size={15} /> {t('invHistory')}
                        </button>
                        <button type="button" className="km-btn-primary" onClick={() => setShowAddModal(true)}>
                            <Plus size={16} /> {t('invAddItem')}
                        </button>
                    </div>
                </div>

                {errorMsg && (
                    <div className="km-sonar" style={{ background: '#251c14' }}>
                        <div style={{ fontSize: '0.86rem', color: '#f5b726' }}>{errorMsg}</div>
                    </div>
                )}

                <AnimatedTabs
                    layoutId="inventory-cat-tabs"
                    activeTab={activeCategory}
                    onChange={setActiveCategory}
                    tabs={categoryTabs}
                />

                {/* Stock Health Distribution Meter */}
                {!loading && filteredItems.length > 0 && (() => {
                    const lowCount = filteredItems.filter((item) => {
                        const qty = Number(item.quantity || 0);
                        const s = String(item.status || '').toLowerCase();
                        return s.includes('low') || s.includes('out') || qty <= 10;
                    }).length;
                    const okCount = filteredItems.length - lowCount;
                    return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700 }}>
                                <span style={{ color: 'var(--km-leaf-800)' }}>
                                    {t('invInStock')}: <span className="km-num">{okCount}</span>
                                </span>
                                <span style={{ color: lowCount > 0 ? 'var(--km-clay-700)' : 'var(--km-ink-muted)' }}>
                                    {t('invLowStock')}: <span className="km-num">{lowCount}</span>
                                </span>
                            </div>
                            <div style={{ display: 'flex', height: '10px', gap: '3px', borderRadius: '999px', overflow: 'hidden', background: 'rgba(27,21,16,0.08)' }}>
                                {okCount > 0 && <div style={{ flex: okCount, background: 'linear-gradient(90deg, #2f6f3e 0%, #5ca844 100%)', borderRadius: '999px' }} />}
                                {lowCount > 0 && <div style={{ flex: lowCount, background: 'linear-gradient(90deg, #c8431b 0%, #ff7a52 100%)', borderRadius: '999px' }} />}
                            </div>
                        </div>
                    );
                })()}

                {/* Ruled Stock Strips */}
                <div className="km-strip-list">
                    {loading && (
                        <div style={{ padding: '20px 4px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div className="km-skeleton" style={{ width: '70%' }} />
                            <div className="km-skeleton" style={{ width: '48%' }} />
                        </div>
                    )}

                    {!loading && filteredItems.length === 0 && (
                        <div style={{ padding: '24px 4px', fontSize: '0.92rem', color: 'var(--km-ink-secondary)' }}>
                            {t('invEmpty')}
                        </div>
                    )}

                    {!loading && filteredItems.map((item, idx) => {
                        const qty = Number(item.quantity || 0);
                        const isLow = String(item.status || '').toLowerCase().includes('low') || String(item.status || '').toLowerCase().includes('out') || qty <= 10;
                        const pctMax = Math.max(50, qty * 1.4);
                        return (
                            <div
                                key={item.item_id || item._id || idx}
                                className="km-strip-row"
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'minmax(0, 1.3fr) minmax(120px, 0.8fr) auto',
                                    gap: '16px',
                                    alignItems: 'center',
                                    padding: '16px 6px',
                                }}
                            >
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontSize: '1.04rem', fontWeight: 700, display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                                        <span>{item.name}</span>
                                        <span style={{ fontSize: '0.74rem', color: 'var(--km-ink-muted)', fontWeight: 500 }}>{item.category}</span>
                                    </div>
                                    <div style={{ marginTop: '7px' }}>
                                        <CycleTicks value={Math.min(qty, pctMax)} max={pctMax} tone={isLow ? 'warn' : 'ok'} ticks={16} />
                                    </div>
                                </div>

                                <div>
                                    <div className="km-num" style={{ fontSize: '1rem', fontWeight: 700, color: isLow ? 'var(--km-clay-700)' : 'var(--km-ink)' }}>
                                        {qty} <span style={{ fontSize: '0.72rem', fontWeight: 500, opacity: 0.65 }}>{item.unit || 'kg'}</span>
                                    </div>
                                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: isLow ? 'var(--km-clay-700)' : 'var(--km-leaf-800)' }}>
                                        {isLow ? t('invLowStock') : t('invInStock')}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                        type="button"
                                        className="km-btn-secondary"
                                        style={{ padding: '6px 11px', fontSize: '0.76rem' }}
                                        onClick={() => { setAdjustQty('5'); setAdjustModal({ mode: 'use', item }); }}
                                    >
                                        <Minus size={13} /> {t('invUse')}
                                    </button>
                                    <button
                                        type="button"
                                        className="km-btn-primary"
                                        style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                                        onClick={() => { setAdjustQty('10'); setAdjustModal({ mode: 'restock', item }); }}
                                    >
                                        <Plus size={13} /> {t('invAdd')}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <ContourDivider />

            {/* Stored Harvest Health Plate */}
            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    <div className="km-section-head">
                        <span>{t('invStoredMonitor')}</span>
                        <span className="km-num" style={{ fontSize: '0.72rem', opacity: 0.62 }}>{stockCards.length} {t('invLots')}</span>
                    </div>
                    {stockCards.length > 0 ? (
                        <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                            {stockCards.map((card, i) => {
                                const hs = String(card.healthStatus || '').toUpperCase();
                                const isWarn = hs === 'CRITICAL' || hs === 'AT_RISK';
                                return (
                                    <div key={card.id || i} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '16px',
                                        padding: '15px 0',
                                        borderBottom: '1px dashed rgba(243,236,224,0.16)',
                                        flexWrap: 'wrap',
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>{localizeCrop(card.cropName || card.title || 'Stored Crop', language)}</div>
                                            <div style={{ fontSize: '0.78rem', color: 'rgba(243,236,224,0.68)' }}>{card.location || card.storageAdvice || 'Check moisture regularly'}</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div className="km-num" style={{ fontSize: '0.88rem', fontWeight: 700 }}>{card.quantityLabel || card.quantity || '—'}</div>
                                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: isWarn ? '#ff7a52' : '#8ce063' }}>{localizeStatus(card.healthStatus || 'good', language)}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(243,236,224,0.66)' }}>
                            {t('invNoLots')}
                        </p>
                    )}
                </div>
            </section>

            {/* Add Item Loam Sheet */}
            <AnimatePresence>
                {showAddModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="km-sheet-backdrop" onClick={() => setShowAddModal(false)}>
                        <motion.form
                            initial={{ opacity: 0, y: 18, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12 }}
                            className="km-sheet"
                            onSubmit={handleAddItem}
                            onClick={(e) => e.stopPropagation()}
                            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3 style={{ margin: 0, color: '#f7f1e6', fontSize: '1.2rem', fontWeight: 800 }}>{t('invAddModalTitle')}</h3>
                                <button type="button" onClick={() => setShowAddModal(false)} style={{ background: 'transparent', border: 'none', color: '#f3ece0', cursor: 'pointer' }}><X size={18} /></button>
                            </div>
                            <input required className="km-input-line" placeholder={t('invNamePlaceholder')} value={addItemForm.name} onChange={(e) => setAddItemForm({ ...addItemForm, name: e.target.value })} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }} />
                            <select className="km-select-line" value={addItemForm.category} onChange={(e) => setAddItemForm({ ...addItemForm, category: e.target.value })} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }}>
                                <option value="Seeds" style={{ background: '#1b1510' }}>{t('invTabSeeds')}</option>
                                <option value="Fertilizers" style={{ background: '#1b1510' }}>{t('invTabFert')}</option>
                                <option value="Pesticides" style={{ background: '#1b1510' }}>{t('invTabPest')}</option>
                                <option value="Equipment" style={{ background: '#1b1510' }}>{t('invTabEquip')}</option>
                                <option value="Harvest" style={{ background: '#1b1510' }}>{t('invTabHarvest')}</option>
                            </select>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <input required type="number" min="0" step="any" className="km-input-line km-num" placeholder={t('invQtyPlaceholder')} value={addItemForm.quantity} onChange={(e) => setAddItemForm({ ...addItemForm, quantity: e.target.value })} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }} />
                                <input className="km-input-line" placeholder={t('invUnitPlaceholder')} value={addItemForm.unit} onChange={(e) => setAddItemForm({ ...addItemForm, unit: e.target.value })} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }} />
                            </div>
                            <input type="number" min="0" step="any" className="km-input-line km-num" placeholder={t('invCostPlaceholder')} value={addItemForm.cost_per_unit} onChange={(e) => setAddItemForm({ ...addItemForm, cost_per_unit: e.target.value })} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }} />
                            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                <button type="submit" disabled={submitting} className="km-btn-brass">{submitting ? '...' : t('invSaveItem')}</button>
                                <button type="button" className="km-btn-ghost-loam" onClick={() => setShowAddModal(false)}>{t('cancel')}</button>
                            </div>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Restock / Use Sheet */}
            <AnimatePresence>
                {adjustModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="km-sheet-backdrop" onClick={() => setAdjustModal(null)}>
                        <motion.form
                            initial={{ opacity: 0, y: 18, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12 }}
                            className="km-sheet"
                            onSubmit={handleConfirmAdjust}
                            onClick={(e) => e.stopPropagation()}
                            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
                        >
                            <h3 style={{ margin: 0, color: '#f7f1e6', fontSize: '1.18rem', fontWeight: 800 }}>
                                {adjustModal.mode === 'restock' ? t('invRestock') : t('invUseStock')} · {adjustModal.item.name}
                            </h3>
                            <input required type="number" min="0.1" step="any" className="km-input-line km-num" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} style={{ color: '#f7f1e6', borderBottomColor: 'rgba(243,236,224,0.28)' }} />
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="submit" disabled={submitting} className="km-btn-brass">{submitting ? '...' : t('confirm')}</button>
                                <button type="button" className="km-btn-ghost-loam" onClick={() => setAdjustModal(null)}>{t('cancel')}</button>
                            </div>
                        </motion.form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* History Sheet */}
            <AnimatePresence>
                {showHistoryModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="km-sheet-backdrop" onClick={() => setShowHistoryModal(false)}>
                        <motion.div
                            initial={{ opacity: 0, y: 18, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12 }}
                            className="km-sheet"
                            onClick={(e) => e.stopPropagation()}
                            style={{ maxHeight: '76vh', overflowY: 'auto' }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <h3 style={{ margin: 0, color: '#f7f1e6', fontSize: '1.18rem', fontWeight: 800 }}>{t('invHistoryTitle')}</h3>
                                <button type="button" onClick={() => setShowHistoryModal(false)} style={{ background: 'transparent', border: 'none', color: '#f3ece0', cursor: 'pointer' }}><X size={18} /></button>
                            </div>
                            {historyData.length > 0 ? historyData.map((h, i) => (
                                <div key={i} style={{ padding: '10px 0', borderBottom: '1px dashed rgba(243,236,224,0.16)', fontSize: '0.84rem' }}>
                                    <div style={{ fontWeight: 700 }}>{h.item_name || h.name || 'Stock Entry'}</div>
                                    <div className="km-num" style={{ fontSize: '0.72rem', color: 'rgba(243,236,224,0.62)' }}>
                                        {h.action || h.type || 'UPDATE'} · {h.quantity ?? ''} {h.unit || ''}
                                    </div>
                                </div>
                            )) : (
                                <p style={{ fontSize: '0.88rem', color: 'rgba(243,236,224,0.64)' }}>{t('invNoHistory')}</p>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Inventory;
