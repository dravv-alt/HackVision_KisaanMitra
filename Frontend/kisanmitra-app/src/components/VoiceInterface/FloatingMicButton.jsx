import React from 'react';
import { Mic } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './styles/voice-interface.css';

const FloatingMicButton = ({ onClick }) => {
    const { t } = useLanguage();
    return (
        <button
            type="button"
            onClick={onClick}
            className="km-fab-mic"
            aria-label={t('askAssistant')}
            title={t('askAssistant')}
        >
            <span className="km-fab-mic-dot">
                <Mic size={19} color="#1b1510" strokeWidth={2.4} />
            </span>
            <span className="km-fab-mic-label">{t('askAssistant')}</span>
        </button>
    );
};

export default FloatingMicButton;
