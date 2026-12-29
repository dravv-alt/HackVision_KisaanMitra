import React from 'react';
import { TrendingUp, TrendingDown, Minus, IndianRupee } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { localizeCrop } from '../../../utils/formatters';

const MarketPriceCard = ({ crop, price, trendValue, trendDir, lastUpdated }) => {
    const { t, language } = useLanguage();

    let trendColor = 'var(--vi-parchment)';
    let TrendIcon = Minus;
    let trendText = t('vcStable');

    if (trendDir === 'up') {
        trendColor = 'var(--vi-leaf)';
        TrendIcon = TrendingUp;
        trendText = t('vcRising');
    } else if (trendDir === 'down') {
        trendColor = 'var(--vi-clay)';
        TrendIcon = TrendingDown;
        trendText = t('vcFalling');
    }

    return (
        <div className="voice-card">
            <div className="voice-card-header">
                <IndianRupee size={18} color="var(--vi-brass)" />
                <span className="voice-card-title">{t('vcMandiPrice')} — {localizeCrop(crop, language)}</span>
            </div>

            <div style={{ margin: '14px 0', padding: '14px 0', borderBottom: '1px dashed var(--vi-rule)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--vi-muted)', marginBottom: '4px' }}>{t('vcCurrentPrice')}</div>
                <div className="km-num" style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--vi-brass)' }}>
                    {price}{' '}
                    <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--vi-parchment)', fontFamily: 'var(--font-family)' }}>
                        {t('vcPerQuintal')}
                    </span>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '10px', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--vi-muted)' }}>{t('vcTrendWeek')}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: trendColor, fontWeight: 700 }}>
                    {React.createElement(TrendIcon, { size: 16 })}
                    {trendText} {trendValue}
                </span>
            </div>

            <div style={{ fontSize: '0.76rem', color: 'var(--vi-muted)' }}>
                {t('vcLastUpdated')} {lastUpdated}
            </div>
        </div>
    );
};

export default MarketPriceCard;
