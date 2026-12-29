import React, { useEffect, useRef } from 'react';
import CropCard from './cards/CropCard';
import MarketPriceCard from './cards/MarketPriceCard';
import SchemeCard from './cards/SchemeCard';
import ConfirmationCard from './cards/ConfirmationCard';
import FinanceCard from './cards/FinanceCard';
import StockCard from './cards/StockCard';
import ContextIndicator from './ContextIndicator';
import AudioPlayer from './AudioPlayer';
import TranscriptBox from './TranscriptBox';
import { useLanguage } from '../../context/LanguageContext';

const ConversationView = ({ messages, onQuickReply }) => {
    const { t } = useLanguage();
    const chatEndRef = useRef(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const renderCard = (card, idx = 0) => {
        if (!card) return null;
        const cardType = card.card_type || card.type;
        const details = card.details || card.data || {};

        switch (cardType) {
            case 'crop':
            case 'cropRecommendation':
                return (
                    <CropCard
                        key={idx}
                        data={{
                            name: details.crop_name || details.name || card.title,
                            water: details.water || 'Moderate',
                            duration: details.duration || '110-130 days',
                            expected: details.profit_level ? `${details.profit_level} profit` : (details.expected || 'High'),
                            risk: (details.risks && details.risks[0]) || details.risk || 'Low',
                        }}
                    />
                );
            case 'market':
            case 'marketPrice':
                return (
                    <MarketPriceCard
                        key={idx}
                        crop={details.crop_name || details.crop || card.title}
                        price={details.price !== undefined ? `₹${details.price}` : 'N/A'}
                        trend={details.trend}
                        trendValue={details.trend_hindi || ''}
                        trendDir={details.trend === 'rising' ? 'up' : details.trend === 'falling' ? 'down' : 'flat'}
                        lastUpdated={details.market_name || details.lastUpdated || 'Today'}
                    />
                );
            case 'scheme':
            case 'governmentScheme':
                return (
                    <SchemeCard
                        key={idx}
                        title={details.scheme_name || details.title || card.title}
                        benefitAmount={details.eligible ? 'Eligible' : (details.benefitAmount || 'Check Rules')}
                        description={(details.reasons && details.reasons[0]) || card.summary || details.description || ''}
                        isTopRecommendation={Boolean(details.eligible)}
                    />
                );
            case 'financialInsight':
                return <FinanceCard key={idx} {...details} />;
            case 'stockUpdate':
                return <StockCard key={idx} {...details} />;
            case 'confirmation':
                return (
                    <ConfirmationCard
                        key={idx}
                        question={details.question || card.summary || t('vcConfirmQ')}
                        details={details.items || details.details || []}
                        onConfirm={() => onQuickReply?.(t('vcYes'))}
                        onCancel={() => onQuickReply?.(t('vcNo'))}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

            {/* Chat Area - Flexible Height */}
            <div className="chat-area">
                {messages.length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '40px' }}>
                        {t('viStartHint')}
                    </div>
                )}

                {messages.map((msg, idx) => (
                    <div key={idx} style={{ marginBottom: '24px' }}>

                        {/* Context Indicator (if present, usually for AI msgs) */}
                        {msg.context && (
                            <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
                                <ContextIndicator contextItems={msg.context} />
                            </div>
                        )}

                        <div className={`message-bubble ${msg.type === 'user' ? 'message-user' : 'message-ai'}`}>

                            {/* Text Content */}
                            {msg.text && <div style={{ marginBottom: (msg.cards?.length || msg.cardData || msg.audio) ? '12px' : '0' }}>{msg.text}</div>}

                            {/* Render Cards if present */}
                            {Array.isArray(msg.cards) && msg.cards.map((card, cIdx) => renderCard(card, cIdx))}
                            {!msg.cards?.length && msg.cardData && renderCard(msg.cardData)}

                            {/* Audio Player & Transcript (for AI) */}
                            {msg.type === 'ai' && (
                                <>
                                    {msg.audio?.audioBase64 && (
                                        <AudioPlayer
                                            duration={msg.audio.duration}
                                            transcript={msg.audio.transcript}
                                            audioBase64={msg.audio.audioBase64}
                                        />
                                    )}
                                    {msg.transcript && <TranscriptBox text={msg.transcript} />}
                                </>
                            )}

                            {/* Timestamp */}
                            <div style={{
                                marginTop: '8px',
                                fontSize: '0.7rem',
                                color: 'var(--text-secondary)',
                                textAlign: msg.type === 'user' ? 'right' : 'left',
                                opacity: 0.7
                            }}>
                                {msg.timestamp}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={chatEndRef} />
            </div>
        </div>
    );
};

export default ConversationView;
