import React, { useState, useEffect } from 'react';
import FloatingMicButton from './VoiceInterface/FloatingMicButton';
import VoiceInterface from './VoiceInterface/VoiceInterface';

const VoiceAgent = ({ showFab = true }) => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const openVoice = () => setIsOpen(true);
        window.addEventListener('kisanmitra:open-voice', openVoice);
        return () => window.removeEventListener('kisanmitra:open-voice', openVoice);
    }, []);

    return (
        <>
            {showFab && !isOpen && <FloatingMicButton onClick={() => setIsOpen(true)} />}
            <VoiceInterface
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
            />
        </>
    );
};

export default VoiceAgent;
