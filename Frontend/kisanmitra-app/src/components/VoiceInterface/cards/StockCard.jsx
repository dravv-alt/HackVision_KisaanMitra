import React from 'react';
import { Package, AlertTriangle, CheckCircle } from 'lucide-react';
import '../styles/voice-interface.css';

const StockCard = ({ crop_name, quantity_kg, health_status, shelf_life_days, reasons = [] }) => {
    const statusLower = String(health_status || 'good').toLowerCase();
    const isCritical = statusLower === 'critical';
    const isWarning = statusLower === 'warning';
    const badgeColor = isCritical ? '#D32F2F' : isWarning ? '#EF6C00' : '#2E7D32';
    const badgeBg = isCritical ? '#FFEBEE' : isWarning ? '#FFF3E0' : '#E8F5E9';

    return (
        <div className="voice-card">
            <div className="voice-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Package size={20} color="#4CAF50" />
                    <span className="voice-card-title">{crop_name} Stock</span>
                </div>
                <span style={{
                    padding: '4px 10px',
                    borderRadius: '12px',
                    backgroundColor: badgeBg,
                    color: badgeColor,
                    fontSize: '0.75rem',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                }}>
                    {isCritical || isWarning ? <AlertTriangle size={12} /> : <CheckCircle size={12} />}
                    {statusLower}
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', margin: '12px 0' }}>
                <div style={{ padding: '12px', backgroundColor: '#FDFCF6', borderRadius: '10px', border: '1px solid #E6DCC8' }}>
                    <div style={{ fontSize: '0.75rem', color: '#6B6358', fontWeight: 'bold' }}>QUANTITY</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#423E37' }}>{quantity_kg} kg</div>
                </div>
                <div style={{ padding: '12px', backgroundColor: '#FDFCF6', borderRadius: '10px', border: '1px solid #E6DCC8' }}>
                    <div style={{ fontSize: '0.75rem', color: '#6B6358', fontWeight: 'bold' }}>SHELF LIFE</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#423E37' }}>{shelf_life_days} days</div>
                </div>
            </div>

            {reasons?.length > 0 && (
                <ul style={{ margin: '8px 0 0 18px', padding: 0, fontSize: '0.85rem', color: '#6B6358' }}>
                    {reasons.slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}
                </ul>
            )}
        </div>
    );
};

export default StockCard;
