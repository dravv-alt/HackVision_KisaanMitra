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
    LabelList,
    Cell,
} from 'recharts';
import { apiFetch } from '../utils/apiClient';
import ContourDivider from '../components/krishi/ContourDivider';
import AnimatedTabs from '../components/ui/AnimatedTabs';
import { KmChartGradients, KmChartTooltip } from '../components/krishi/ChartPrimitives';
import { formatCompactINR } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

const PostHarvestStage = () => {
    const { t } = useLanguage();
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
        { name: (planResult?.best_market_name || 'Best').replace(/ Mandi$/i, ''), net: Math.round(Number(planResult?.net_profit || 0)), isBest: true },
        ...planResult.alternative_markets.map((m, idx) => ({
            name: (m.market_name || m.name || `Mandi ${idx + 1}`).replace(/ Mandi$/i, ''),
            net: Math.round(Number(m.net_profit || 0)),
            isBest: false,
        })),
    ].sort((a, b) => b.net - a.net) : [];

    const bestNet = Number(planResult?.net_profit || 0);

    return (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="km-page-pad" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', fontWeight: 800, margin: 0, lineHeight: 1.04 }}>
                        {t('phTitle')}
                    </h1>
                    <p style={{ margin: '6px 0 0 0', fontSize: '0.94rem', color: 'var(--km-ink-secondary)' }}>
                        {t('phSub')}
                    </p>
                </div>

                <AnimatedTabs
                    layoutId="post-harvest-tabs"
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    tabs={[
                        { id: 'market', label: t('phTabMarket'), icon: TrendingUp },
                        { id: 'residuals', label: t('phTabParali'), icon: Recycle },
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
                            <label htmlFor="ph-crop" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>{t('phCropLabel')}</label>
                            <select id="ph-crop" className="km-select-line" value={crop} onChange={(e) => setCrop(e.target.value)}>
                                <option value="wheat">{t('optWheat')}</option>
                                <option value="rice">{t('optRice')}</option>
                                <option value="onion">{t('optOnion')}</option>
                                <option value="potato">{t('optPotato')}</option>
                                <option value="tomato">{t('optTomato')}</option>
                                <option value="cotton">{t('optCotton')}</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="ph-qty" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--km-ink-secondary)', marginBottom: '4px' }}>{t('phQtyLabel')}</label>
                            <input id="ph-qty" type="number" min="1" className="km-input-line km-num" value={quintals} onChange={(e) => setQuintals(e.target.value)} />
                        </div>
                        <div>
                            <button type="submit" disabled={loading} className="km-btn-primary" style={{ width: '100%', padding: '12px 20px' }}>
                                {loading ? t('plnAnalyzing') : `${t('phCompareBtn')} →`}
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
                                {t('phTransport')} ₹{Math.round(Number(planResult?.transport_cost || 0)).toLocaleString('en-IN')} · {t('phStorage')} ₹{Math.round(Number(planResult?.storage_cost || 0)).toLocaleString('en-IN')}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.76rem', color: 'var(--km-ink-secondary)' }}>{t('phEstProfit')}</div>
                            <div className="km-num" style={{ fontSize: '2rem', fontWeight: 700, color: bestNet < 0 ? 'var(--km-clay-700)' : 'var(--km-leaf-800)' }}>
                                {bestNet < 0 ? '−' : '+'}₹{Math.abs(Math.round(bestNet)).toLocaleString('en-IN')}
                            </div>
                            <button type="button" className="km-btn-secondary" style={{ marginTop: '8px', padding: '6px 12px', fontSize: '0.76rem' }} onClick={() => setAnalysisDone(false)}>
                                <RotateCcw size={13} /> {t('phAnalyzeAnother')}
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
                                        <div className="km-section-head">
                                            <span>{t('phChartTitle')}</span>
                                            <span className="km-num" style={{ fontSize: '0.72rem', color: '#f5b726' }}>{chartData.length}</span>
                                        </div>
                                        <div style={{ width: '100%', height: `${Math.max(210, chartData.length * 46)}px` }}>
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 64, left: 10, bottom: 4 }}>
                                                    <KmChartGradients />
                                                    <CartesianGrid strokeDasharray="3 4" stroke="rgba(243,236,224,0.1)" horizontal={false} />
                                                    <XAxis type="number" tickFormatter={formatCompactINR} tick={{ fill: 'rgba(243,236,224,0.58)', fontSize: 11, fontFamily: 'Martian Mono, monospace' }} axisLine={{ stroke: 'rgba(243,236,224,0.18)' }} tickLine={false} />
                                                    <YAxis type="category" dataKey="name" width={112} tick={{ fill: '#f3ece0', fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
                                                    <ReferenceLine x={0} stroke="rgba(243,236,224,0.34)" />
                                                    <Tooltip content={<KmChartTooltip />} cursor={{ fill: 'rgba(243,236,224,0.05)' }} />
                                                    <Bar name={t('phColNet')} dataKey="net" radius={[0, 7, 7, 0]} barSize={24}>
                                                        {chartData.map((entry, idx) => (
                                                            <Cell
                                                                key={entry.name}
                                                                fill={entry.net < 0 ? 'url(#kmGradClayH)' : (entry.isBest || idx === 0 ? 'url(#kmGradBrassH)' : 'url(#kmGradLeafH)')}
                                                            />
                                                        ))}
                                                        <LabelList dataKey="net" position="right" formatter={formatCompactINR} style={{ fill: '#f7f1e6', fontSize: 11, fontWeight: 700, fontFamily: 'Martian Mono, monospace' }} />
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
                                                <th style={{ padding: '10px 6px' }}>{t('phColMandi')}</th>
                                                <th style={{ padding: '10px 6px' }}>{t('phColDist')}</th>
                                                <th style={{ padding: '10px 6px' }}>{t('phColRate')}</th>
                                                <th style={{ padding: '10px 6px', textAlign: 'right' }}>{t('phColNet')}</th>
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
                                {t('phEmptyHint')}
                            </p>
                        )
                    ) : (
                        <div style={{ borderTop: '1px solid rgba(243,236,224,0.18)' }}>
                            {[
                                { num: '01', title: t('phOpt1Title'), desc: t('phOpt1Desc'), value: t('phOpt1Val') },
                                { num: '02', title: t('phOpt2Title'), desc: t('phOpt2Desc'), value: t('phOpt2Val') },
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
