import React from 'react';

const BotanicalGlyph = ({ stage = 'vegetative', status = 'ok', name = '', index = 0, size = 46 }) => {
    const isWarn = status === 'warn' || /crit|pest|need|warn|yellow|orange|red/i.test(String(status));
    const stem = isWarn ? '#b83c17' : '#263827';
    const text = `${stage} ${name}`.toLowerCase();
    const isOnion = /onion|प्याज|कांदा/.test(text);
    const isFlower = /flower|fruit|ripen|harvest|mustard|सरसों|मोहरी/.test(text);

    return (
        <svg width={size} height={size} viewBox="0 0 46 46" fill="none" aria-hidden="true">
            <path d="M5 34 Q23 31 41 34 L39 40 Q23 42 7 40 Z" fill="rgba(37,28,20,0.14)" />
            <path d="M5 34 Q23 31 41 34" stroke="#251c14" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M23 33.5 C21 37 20 39 18 41 M23 33.5 L23 41 M23 33.5 C25 37 26 39 28 41" stroke="#5a4532" strokeWidth="1" opacity="0.7" strokeLinecap="round" />
            <g className="km-sway" style={{ animationDelay: `${index * -1.4}s` }}>
                {isOnion ? (
                    <>
                        <path d="M23 21 C18 22 15.5 27 17.5 32.5 C20 34 26 34 28.5 32.5 C30.5 27 28 22 23 21Z" fill="#a24352" stroke="#251c14" strokeWidth="1.2" />
                        <path d="M23 22 C21.5 26 21.5 30 22.5 33 M23 22 C24.5 26 24.5 30 23.5 33" stroke="rgba(255,235,238,0.45)" strokeWidth="0.9" />
                        <path d="M21 21 C19 15 17 10 15.5 6.5 M23 21 C23 14 23 9 23 5 M25 21 C27 15 29 10 30.5 6.5" stroke="#2f6f3e" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                ) : isFlower ? (
                    <>
                        <path d="M23 33 C22.5 25 23.5 16 24 8" stroke={stem} strokeWidth="2" strokeLinecap="round" />
                        <path d="M23 26 C15 24 12 19 13.5 15 C18 16.5 21.5 20.5 23 26Z" fill="rgba(47,111,62,0.34)" stroke={stem} strokeWidth="1.2" />
                        <path d="M23.2 22 C30.5 20 33.5 15 32 11.5 C27.5 13 24.5 16.5 23.2 22Z" fill="rgba(47,111,62,0.34)" stroke={stem} strokeWidth="1.2" />
                        <circle cx="24" cy="7.5" r="3.2" fill="#e59c0b" stroke={stem} strokeWidth="1.1" />
                        <circle cx="18" cy="10.5" r="2.1" fill="#f5b726" stroke={stem} strokeWidth="0.9" />
                        <circle cx="29.5" cy="10.5" r="2.1" fill="#f5b726" stroke={stem} strokeWidth="0.9" />
                        <circle cx="21" cy="14" r="1.4" fill="#e59c0b" />
                    </>
                ) : (
                    <>
                        <path d="M23 33 C22.5 24 23.5 14 26 6" stroke={stem} strokeWidth="2" strokeLinecap="round" />
                        <path d="M22.8 26 C15 24.5 11.5 19 12.5 15.5 C17 17.5 20.5 21 22.8 26Z" fill="rgba(47,111,62,0.3)" stroke={stem} strokeWidth="1.2" />
                        <path d="M24.2 14 C19.5 12 17.5 9.5 18 7.5 M24.6 10.5 C20.5 9 19 6.5 19.8 4.8 M24 17.5 C19.5 15.8 17 13 17.6 11" stroke="#d48c00" strokeWidth="1.9" strokeLinecap="round" />
                        <path d="M24.8 14 C29 12.8 31.5 10.5 31.5 8.5 M25.2 10.5 C29 9.5 31 7.2 31.2 5.4 M24.4 17.5 C29 16.5 31.8 14 31.8 12" stroke="#e59c0b" strokeWidth="1.9" strokeLinecap="round" />
                    </>
                )}
            </g>
        </svg>
    );
};

export default BotanicalGlyph;
