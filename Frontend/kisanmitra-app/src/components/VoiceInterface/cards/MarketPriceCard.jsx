import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import '../styles/voice-interface.css';
import { useLanguage } from '../../../context/LanguageContext';
import { localizeCrop } from '../../../utils/formatters';

const MarketPriceCard = ({ crop, price, trendValue, trendDir, lastUpdated }) => {
    const { t, language } = useLanguage();

    // Determine trend styles
    let trendColor = 'var(--color-text-muted)';
    let TrendIcon = Minus;
    let trendText = t('vcStable');

    if (trendDir === 'up') {
        trendColor = 'var(--color-primary-green)';
        TrendIcon = TrendingUp;
        trendText = t('vcRising');
    } else if (trendDir === 'down') {
        trendColor = '#EF5350';
        TrendIcon = TrendingDown;
        trendText = t('vcFalling');
    }

    return (
        <div className="voice-card">
            {/* Header */}
            <div className="voice-card-header">
                <span style={{ fontSize: '24px' }}>💰</span>
                <span className="voice-card-title">{t('vcMandiPrice')} - {localizeCrop(crop, language)}</span>
            </div>

            {/* Price section */}
            <div style={{
                margin: '16px 0',
                padding: '16px',
                backgroundColor: 'rgba(255,255,255,0.6)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)'
            }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>{t('vcCurrentPrice')}</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--color-text-dark)' }}>{price} <span style={{ fontSize: '1rem', fontWeight: 'normal' }}>{t('vcPerQuintal')}</span></div>
            </div>

            {/* Trend section */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>{t('vcTrendWeek')}</div>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: trendColor,
                    fontWeight: '600',
                    fontSize: '1rem'
                }}>
                    <TrendIcon size={20} />
                    <span>{trendText} {trendValue}</span>
                </div>
            </div>

            {/* Footer */}
            <div style={{
                borderTop: '1px solid var(--color-border)',
                paddingTop: '12px',
                fontSize: '0.8rem',
                color: 'var(--color-text-muted)'
            }}>
                {t('vcLastUpdated')} {lastUpdated}
            </div>
        </div>
    );
};

export default MarketPriceCard;
