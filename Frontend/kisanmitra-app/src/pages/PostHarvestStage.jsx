import React, { useState } from 'react';
import { TrendingUp, Recycle, RotateCcw } from 'lucide-react';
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
import ContourDivider from '../components/krishi/ContourDivider';
import AnimatedTabs from '../components/ui/AnimatedTabs';

const PostHarvestStage = () => {
    const [activeTab, setActiveTab] = useState('market');
    const [analysisDone, setAnalysisDone] = useState(false);
    const [crop, setCrop] = useState('wheat');
    const [quintals, setQuintals] = useState('50');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [planResult, setPlanResult] = useState(null);

    const handleAnalyzeMarket = async (e) => {
        if (e) e.preventDefault();
        const qtyQuintals = Number(quintals);
        if (!qtyQuintals || qtyQuintals <= 0) {
            setErrorMsg('Enter a positive quantity in quintals.');
            return;
        }
        setLoading(true);
        setErrorMsg('');
        const todayStr = new Date().toISOString().slice(0, 10);
        try {
            const res = await apiFetch('/post-harvest/plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop_name: crop,
                    quantity_kg: qtyQuintals * 100,
                    farmer_location: [30.9010, 75.8573],
                    harvest_date: todayStr,
                    today_date: todayStr,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.detail || 'Post-harvest analysis failed');
            setPlanResult(data);
            setAnalysisDone(true);
        } catch (err) {
            setErrorMsg(err.message || 'Unable to compute post-harvest plan.');
        } finally {
            setLoading(false);
        }
    };

    const chartData = analysisDone && Array.isArray(planResult?.alternative_markets) ? [
        { name: (planResult?.best_market_name || 'Best').replace(/ Mandi$/i, ''), net: Math.round(Number(planResult?.net_profit || 0)) },
        ...planResult.alternative_markets.map((m, idx) => ({
            name: (m.market_name || m.name || `Mandi ${idx + 1}`).replace(/ Mandi$/i, ''),
            net: Math.round(Number(m.net_profit || 0)),
        })),
    ] : [];

    const bestNet = Number(planResult?.net_profit || 0);

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                        Post-Harvest Strategy
                    </h1>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)' }}>
                        Compare APMC net returns after transport & storage, or monetize stubble.
                    </p>
                </div>

                <AnimatedTabs
                    layoutId="post-harvest-tabs"
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { id: 'market', label: 'Market & Selling', icon: TrendingUp },
                        { id: 'residuals', label: 'Stubble (Parali)', icon: Recycle },
                    ]}
                />

                {activeTab === 'market' && !analysisDone && (
                    <form onSubmit={handleAnalyzeMarket} style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '22px',
                        alignItems: 'end',
                        paddingTop: '14px',
                        borderTop: '1px solid rgba(27,21,16,0.16)',
                    }}>
                        <div>
                            <label htmlFor="ph-crop" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>Crop harvested</label>
                            <select id="ph-crop" className="km-select-line" value={crop} onChange={(e) => setCrop(e.target.value)}>
                                <option value="wheat">Wheat</option>
                                <option value="rice">Rice</option>
                                <option value="onion">Onion</option>
                                <option value="potato">Potato</option>
                                <option value="tomato">Tomato</option>
                                <option value="cotton">Cotton</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="ph-qty" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>Quantity (quintals)</label>
                            <input id="ph-qty" type="number" min="1" className="km-input-line km-num" value={quintals} onChange={(e) => setQuintals(e.target.value)} />
                        </div>
                        <div>
                            <button type="submit" disabled={loading} className="km-btn-primary" style={{ width: '100%', padding: '12px 20px' }}>
                                {loading ? 'Analyzing...' : 'Compare Mandis →'}
                            </button>
                        </div>
                        {errorMsg && <div style={{ gridColumn: '1 / -1', color: 'var(--km-clay-700)', fontWeight: 600, fontSize: '0.86rem' }}>{errorMsg}</div>}
                    </form>
                )}

                {activeTab === 'market' && analysisDone && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px', paddingTop: '14px', borderTop: '1px solid rgba(27,21,16,0.16)' }}>
                        <div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--km-leaf-800)' }}>
                                {(planResult?.storage_decision || 'SELL_NOW').replace(/_/g, ' ')}
                            </div>
                            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '2px 0' }}>{planResult?.best_market_name || 'Best Mandi'}</h2>
                            <div style={{ fontSize: '0.88rem', color: 'var(--km-ink-secondary)' }}>
                                Transport ₹{Math.round(Number(planResult?.transport_cost || 0)).toLocaleString('en-IN')} · Storage ₹{Math.round(Number(planResult?.storage_cost || 0)).toLocaleString('en-IN')}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.76rem', color: 'var(--km-ink-secondary)' }}>Estimated net profit</div>
                            <div className="km-num" style={{ fontSize: '2rem', fontWeight: 700, color: bestNet < 0 ? 'var(--km-clay-700)' : 'var(--km-leaf-800)' }}>
                                {bestNet < 0 ? '−' : '+'}₹{Math.abs(Math.round(bestNet)).toLocaleString('en-IN')}
                            </div>
                            <button type="button" className="km-btn-secondary" style={{ marginTop: '8px', padding: '6px 12px', fontSize: '0.76rem' }} onClick={() => setAnalysisDone(false)}>
                                <RotateCcw size={13} /> Analyze another
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ContourDivider />

            <section className="km-loam-plate">
                <div className="km-loam-inner">
                    {activeTab === 'market' ? (
                        analysisDone ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                                {chartData.length > 0 && (
                                    <div>
                                        <div className="km-section-head"><span>Mandi Net Return Comparison</span></div>
                                        <div style={{ width: '100%', height: '240px' }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={chartData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(243,236,224,0.12)" vertical={false} />
                                                    <XAxis dataKey="name" tick={{ fill: '#f3ece0', fontSize: 12 }} axisLine={false} tickLine={false} />
                                                    <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fill: 'rgba(243,236,224,0.62)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                                    <ReferenceLine y={0} stroke="rgba(243,236,224,0.28)" />
                                                    <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Net Return']} contentStyle={{ borderRadius: '10px', background: '#17110c', border: '1px solid rgba(245,183,38,0.3)', color: '#f3ece0' }} />
                                                    <Bar dataKey="net" radius={[6, 6, 0, 0]} barSize={46}>
                                                        {chartData.map((entry) => <Cell key={entry.name} fill={entry.net >= 0 ? '#4e9a3f' : '#c8431b'} />)}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                )}

                                {Array.isArray(planResult?.alternative_markets) && planResult.alternative_markets.length > 0 && (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                                        <thead>
                                            <tr style={{ borderTop: '1.5px solid rgba(243,236,224,0.28)', borderBottom: '1px solid rgba(243,236,224,0.18)', color: 'rgba(243,236,224,0.6)', fontSize: '0.72rem', textAlign: 'left' }}>
                                                <th style={{ padding: '10px 6px' }}>Mandi</th>
                                                <th style={{ padding: '10px 6px' }}>Distance</th>
                                                <th style={{ padding: '10px 6px' }}>Rate / kg</th>
                                                <th style={{ padding: '10px 6px', textAlign: 'right' }}>Net Return</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {planResult.alternative_markets.map((m, i) => {
                                                const np = Number(m.net_profit || 0);
                                                return (
                                                    <tr key={i} style={{ borderBottom: '1px dashed rgba(243,236,224,0.16)' }}>
                                                        <td style={{ padding: '11px 6px', fontWeight: 700 }}>{m.market_name || m.name || `Mandi ${i + 1}`}</td>
                                                        <td className="km-num" style={{ padding: '11px 6px', fontSize: '0.74rem', color: 'rgba(243,236,224,0.68)' }}>{m.distance_km != null ? `${m.distance_km} km` : '—'}</td>
                                                        <td className="km-num" style={{ padding: '11px 6px', fontSize: '0.74rem' }}>₹{m.price_per_kg ?? m.price ?? '—'}</td>
                                                        <td className="km-num" style={{ padding: '11px 6px', textAlign: 'right', fontWeight: 700, color: np < 0 ? '#ff7a52' : '#8ce063' }}>
                                                            {np < 0 ? '−' : '+'}₹{Math.abs(Math.round(np)).toLocaleString('en-IN')}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        ) : (
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(243,236,224,0.68)', maxWidth: '580px' }}>
                                Select your harvested crop and quantity above to evaluate nearby mandis, transport deductions, storage cost, and sell-vs-hold timing.
                            </p>
                        )
                    ) : (
                        <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                            {[
                                { num: '01', title: 'Sell to Bio-fuel Plant', desc: 'NTPC / biomass buyers purchase stubble with zero field burning.', value: 'Earn ₹2,000 / acre' },
                                { num: '02', title: 'In-Soil Mulching', desc: 'Mix residue back into the topsoil to retain moisture and cut urea cost.', value: 'Save ₹1,500 / acre' },
                            ].map((opt) => (
                                <div key={opt.num} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', padding: '18px 0', borderBottom: '1px dashed rgba(243,236,224,0.16)', flexWrap: 'wrap' }}>
                                    <div>
                                        <span className="km-num" style={{ fontSize: '0.7rem', color: '#f5b726', fontWeight: 700 }}>{opt.num}</span>
                                        <div style={{ fontSize: '1.08rem', fontWeight: 700 }}>{opt.title}</div>
                                        <p style={{ margin: '3px 0 0 0', fontSize: '0.84rem', color: 'rgba(243,236,224,0.7)' }}>{opt.desc}</p>
                                    </div>
                                    <strong style={{ color: '#8ce063', fontSize: '0.9rem' }}>{opt.value}</strong>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default PostHarvestStage;
