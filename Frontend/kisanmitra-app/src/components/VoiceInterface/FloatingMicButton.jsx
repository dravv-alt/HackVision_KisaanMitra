import React from 'react';
import { Mic } from 'lucide-react';
import './styles/voice-interface.css';

const FloatingMicButton = ({ onClick }) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className="km-fab-mic"
            aria-label="Open Voice Assistant"
            title="Ask KisanMitra (Voice Assistant)"
        >
            <span className="km-fab-mic-dot">
                <Mic size={19} color="#FFFFFF" strokeWidth={2.2} />
            </span>
            <span className="km-fab-mic-label">Ask KisanMitra</span>
        </button>
    );
};

export default FloatingMicButton;
