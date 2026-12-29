import React, { useState } from 'react';
import { TrendingUp, Truck, MapPin, DollarSign, Clock, Leaf, Recycle } from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    ReferenceLine,
    Cell,
} from 'recharts';
import { apiFetch } from '../utils/apiClient';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import BorderBeam from '../components/ui/BorderBeam';
import SpotlightCard from '../components/ui/SpotlightCard';
import '../styles/global.css';

const PostHarvestStage = () => {
    const [activeTab, setActiveTab] = useState('market'); // market | residuals
    const [analysisDone, setAnalysisDone] = useState(false);
    const [crop, setCrop] = useState('wheat');
    const [quintals, setQuintals] = useState('50');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [planResult, setPlanResult] = useState(null);

    const handleAnalyzeMarket = async () => {
        const qtyQuintals = Number(quintals);
        if (!qtyQuintals || qtyQuintals <= 0) {
            setErrorMsg('Please enter a positive quantity in quintals.');
            return;
        }
        setLoading(true);
        setErrorMsg('');
        const today = new Date();
        const todayStr = today.toISOString().slice(0, 10);
        try {
            const res = await apiFetch('/post-harvest/plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop_name: crop,
                    quantity_kg: qtyQuintals * 100,
                    farmer_location: [30.9010, 75.8573],
                    harvest_date: todayStr,
                    today_date: todayStr
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.detail || 'Post-harvest analysis failed');
            }
            setPlanResult(data);
            setAnalysisDone(true);
        } catch (err) {
            setErrorMsg(err.message || 'Unable to compute post-harvest plan.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ paddingBottom: '80px' }}>
            {/* Header */}
            <div style={{ marginBottom: '22px' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 2px 0' }}>Post-Harvest Planning</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--km-ink-secondary)', margin: 0 }}>
                    Compare mandis, factor in transport & storage, and explore stubble options.
                </p>
            </div>

            {/* Animated Tabs */}
            <div style={{ marginBottom: '24px' }}>
                <AnimatedTabs
                    layoutId="post-harvest-tabs"
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    fullWidth
                    tabs={[
                        { id: 'market', label: 'Market & Selling', icon: TrendingUp },
                        { id: 'residuals', label: 'Stubbles (Parali)', icon: Recycle },
                    ]}
                />
            </div>

            {/* Market Section */}
            {activeTab === 'market' && (
                !analysisDone ? (
                    <div className="card">
                        <h3 style={{ marginBottom: '16px' }}>Check Best Price</h3>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Crop Harvested</label>
                            <select
                                value={crop}
                                onChange={(e) => setCrop(e.target.value)}
                                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '1rem', backgroundColor: 'white' }}
                            >
                                <option value="wheat">Wheat</option>
                                <option value="rice">Rice</option>
                                <option value="onion">Onion</option>
                                <option value="potato">Potato</option>
                                <option value="tomato">Tomato</option>
                                <option value="cotton">Cotton</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>Quantity (Quintals)</label>
                            <input
                                type="number"
                                min="1"
                                value={quintals}
                                onChange={(e) => setQuintals(e.target.value)}
                                placeholder="e.g. 50"
                                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ccc', fontSize: '1rem' }}
                            />
                        </div>

                        {errorMsg && (
                            <div style={{ marginBottom: '16px', padding: '10px', borderRadius: '8px', backgroundColor: '#FFEBEE', color: '#C62828', fontSize: '0.9rem' }}>
                                {errorMsg}
                            </div>
                        )}

                        <button
                            onClick={handleAnalyzeMarket}
                            disabled={loading}
                            style={{ width: '100%', padding: '14px', backgroundColor: 'var(--color-primary-green)', color: 'white', borderRadius: '8px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer' }}
                        >
                            {loading ? 'Analyzing Mandi Prices...' : 'Analyze Market'}
                        </button>
                    </div>
                ) : (
                    <div>
                        <div style={{
                            backgroundColor: '#E3F2FD',
                            padding: '16px',
                            borderRadius: '12px',
                            marginBottom: '24px',
                            border: '1px solid #90CAF9'
                        }}>
                            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', color: '#1565C0', display: 'flex', alignItems: 'center', gap: '8px', textTransform: 'uppercase' }}>
                                <Clock size={20} /> Recommendation: {(planResult?.storage_decision || 'STORE_AND_SELL').replace(/_/g, ' ')}
                            </h3>
                            <p style={{ margin: '0 0 6px 0', color: '#0D47A1', fontSize: '0.95rem' }}>
                                {planResult?.recommended_wait_days > 0
                                    ? `Wait ${planResult.recommended_wait_days} days (${planResult.storage_type_recommended || 'recommended storage'}). Spoilage risk: ${planResult.spoilage_risk} (safe up to ${planResult.max_safe_storage_days} days).`
                                    : `Sell now at best nearby mandi. Spoilage risk: ${planResult?.spoilage_risk || 'low'}.`}
                            </p>
                            {planResult?.storage_reasoning && (
                                <p style={{ margin: 0, color: '#1565C0', fontSize: '0.85rem' }}>{planResult.storage_reasoning}</p>
                            )}
                        </div>

                        <h4 style={{ marginBottom: '12px', color: 'var(--km-ink-secondary)', fontWeight: 700 }}>Recommended Mandi & Profit Summary</h4>

                        <BorderBeam radius={20} style={{ marginBottom: '20px' }}>
                        <div style={{ padding: '22px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px' }}>
                                <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>{planResult?.best_market_name || 'Best Mandi'}</div>
                                <span className="km-badge km-badge-green">BEST CHOICE</span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', fontSize: '0.9rem', marginBottom: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--km-ink-secondary)' }}>
                                    <TrendingUp size={16} /> Current ₹{planResult?.current_price}/kg → Peak ₹{planResult?.peak_price}/kg ({planResult?.price_trend})
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--km-ink-secondary)' }}>
                                    <Truck size={16} /> Transport ₹{Math.round(Number(planResult?.transport_cost || 0)).toLocaleString('en-IN')} • Storage ₹{Math.round(Number(planResult?.storage_cost || 0)).toLocaleString('en-IN')}
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--km-border)', paddingTop: '12px' }}>
                                <div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--km-ink-secondary)' }}>Estimated Net Profit ({planResult?.profit_margin_percent?.toFixed?.(1) || 0}% margin)</div>
                                    <div style={{ fontWeight: 800, fontFamily: 'var(--font-display)', fontSize: '1.25rem', color: Number(planResult?.net_profit || 0) < 0 ? 'var(--km-terracotta-600)' : 'var(--km-neem-700)' }}>
                                        {Number(planResult?.net_profit || 0) < 0 ? '-' : ''}₹{Math.abs(Math.round(Number(planResult?.net_profit || 0))).toLocaleString('en-IN')}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--km-ink-secondary)' }}>Market Rate</div>
                                    <div style={{ fontWeight: 700, fontFamily: 'var(--font-display)' }}>₹{Math.round((planResult?.market_price || 0) * 100).toLocaleString('en-IN')} / qt</div>
                                </div>
                            </div>
                        </div>
                        </BorderBeam>

                        {Array.isArray(planResult?.alternative_markets) && planResult.alternative_markets.length > 0 && (() => {
                            const chartData = [
                                {
                                    name: (planResult?.best_market_name || 'Best').replace(/ Mandi$/i, ''),
                                    net: Math.round(Number(planResult?.net_profit || 0)),
                                },
                                ...planResult.alternative_markets.map((m, idx) => ({
                                    name: (m.market_name || m.name || `Mandi ${idx + 1}`).replace(/ Mandi$/i, ''),
                                    net: Math.round(Number(m.net_profit || 0)),
                                })),
                            ];
                            return (
                                <SpotlightCard padding="22px" style={{ marginBottom: '20px' }}>
                                    <h4 style={{ fontSize: '1.02rem', fontWeight: 800, margin: '0 0 12px 0' }}>Mandi Net Return Comparison</h4>
                                    <div style={{ width: '100%', height: '220px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartData}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#D4C8B4" vertical={false} />
                                                <XAxis dataKey="name" tick={{ fill: '#4B4036', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fill: '#6F6357', fontSize: 11 }} axisLine={false} tickLine={false} />
                                                <ReferenceLine y={0} stroke="#D4CEC0" />
                                                <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Net Return']} contentStyle={{ borderRadius: '12px', border: '1px solid #D4C8B4' }} />
                                                <Bar dataKey="net" radius={[8, 8, 0, 0]} barSize={44}>
                                                    {chartData.map((entry) => (
                                                        <Cell key={entry.name} fill={entry.net >= 0 ? '#2F6F3E' : '#C8431B'} />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </SpotlightCard>
                            );
                        })()}

                        {Array.isArray(planResult?.alternative_markets) && planResult.alternative_markets.length > 0 && (
                            <>
                                <h4 style={{ marginBottom: '12px', color: 'var(--color-text-muted)' }}>Alternative Mandis</h4>
                                {planResult.alternative_markets.map((m, idx) => (
                                    <div key={idx} className="card" style={{ marginBottom: '12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <strong>{m.market_name || m.name || `Mandi ${idx + 1}`}</strong>
                                            <span>{m.distance_km != null ? `${m.distance_km} km` : ''}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
                                            <span>Price: ₹{m.price_per_kg ?? m.price ?? '-'}/kg</span>
                                            <span style={{ fontWeight: 700, color: Number(m.net_profit || 0) < 0 ? 'var(--km-terracotta-600)' : 'var(--km-neem-700)' }}>
                                                Net: {Number(m.net_profit || 0) < 0 ? '-' : ''}₹{Math.abs(Math.round(Number(m.net_profit || 0))).toLocaleString('en-IN')}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}

                        <button
                            onClick={() => setAnalysisDone(false)}
                            style={{ display: 'block', margin: '24px auto', color: 'var(--color-text-muted)', background: 'none', textDecoration: 'underline', cursor: 'pointer' }}
                        >
                            Analyze Another Crop
                        </button>
                    </div>
                )
            )}

            {/* Residuals Section */}
            {activeTab === 'residuals' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div className="card">
                        <h3 style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Recycle color="var(--color-primary-green)" /> Wheat Straw (Bhusa)
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '16px' }}>
                            Do not burn. You have 2 profitable options.
                        </p>

                        <div style={{
                            border: '1px solid var(--color-border)',
                            borderRadius: '8px',
                            padding: '12px',
                            marginBottom: '12px'
                        }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Sell to Bio-fuel Plant</div>
                            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                                NTPC Plant is buying stubble. Pickup is free.
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', color: 'var(--color-primary-green)' }}>Earn ₹2,000 / acre</span>
                                <button style={{ padding: '6px 12px', backgroundColor: 'var(--color-primary-green)', color: 'white', borderRadius: '4px', fontSize: '0.9rem' }}>Contact</button>
                            </div>
                        </div>

                        <div style={{
                            border: '1px solid var(--color-border)',
                            borderRadius: '8px',
                            padding: '12px'
                        }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Use for Mulching</div>
                            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                                Mix in soil to improve fertility for next crop.
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', color: '#EF6C00' }}>Save ₹1,500 fertilizer</span>
                                <button style={{ padding: '6px 12px', backgroundColor: 'var(--color-bg-beige)', color: 'var(--color-text-dark)', borderRadius: '4px', fontSize: '0.9rem' }}>View Guide</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PostHarvestStage;
