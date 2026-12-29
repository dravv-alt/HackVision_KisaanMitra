import React from 'react';
import { Mic, IndianRupee, Sprout, Bug, Landmark, ArrowRight } from 'lucide-react';
import AnimatedList from '../ui/AnimatedList';

const PROMPTS = [
    { icon: IndianRupee, text: 'Mandi prices?', query: 'आज मंडी भाव क्या है?' },
    { icon: Sprout, text: 'Crop advice?', query: 'मेरी फसल के लिए सलाह दो' },
    { icon: Bug, text: 'Check crop disease?', query: 'मेरी फसल में रोग की जांच कैसे करें?' },
    { icon: Landmark, text: 'Government schemes?', query: 'मेरे लिए सरकारी योजनाएं बताओ' },
];

const IdleHome = ({ onMicClick, onQuickPrompt }) => {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px' }}>
            <div style={{ marginBottom: '26px', position: 'relative' }}>
                <button
                    type="button"
                    className="mic-btn-large"
                    onClick={onMicClick}
                    aria-label="Start speaking"
                >
                    <Mic size={44} color="#FFFFFF" />
                </button>
            </div>

            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px', textAlign: 'center', fontFamily: 'var(--font-display)' }}>
                Bolo, main sun raha hoon
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '34px', textAlign: 'center', fontSize: '0.92rem' }}>
                Tap the mic or pick a quick question below
            </p>

            <div style={{ width: '100%', maxWidth: '420px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--km-ink-muted)', marginBottom: '12px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Try asking about
                </div>

                <AnimatedList gap="10px">
                    {PROMPTS.map((item) => (
                        <Chip
                            key={item.text}
                            icon={item.icon}
                            text={item.text}
                            onClick={() => onQuickPrompt ? onQuickPrompt(item.query) : onMicClick()}
                        />
                    ))}
                </AnimatedList>
            </div>
        </div>
    );
};

const Chip = ({ icon, text, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            padding: '13px 16px',
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid var(--card-border)',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: '0 2px 6px rgba(24, 34, 28, 0.04)',
            transition: 'transform 0.18s ease, border-color 0.18s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.borderColor = '#2F6F3E'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--card-border)'; }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', backgroundColor: 'var(--km-neem-100)', color: 'var(--km-neem-800)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {React.createElement(icon, { size: 17 })}
            </div>
            <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)' }}>{text}</span>
        </div>
        <ArrowRight size={15} color="var(--km-ink-muted)" />
    </button>
);

export default IdleHome;
