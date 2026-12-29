import React, { useState, useEffect, useRef } from 'react';
import { Mic, X, User, Send } from 'lucide-react';
import './styles/voice-interface.css';
import IdleHome from './IdleHome';
import ListeningState from './ListeningState';
import ConversationView from './ConversationView';
import { toast } from 'sonner';
import { apiFetch, getActiveFarmerId } from '../../utils/apiClient';

const VoiceInterface = ({ isOpen, onClose }) => {
    const [viewState, setViewState] = useState('idle'); // idle, listening, conversation
    const [messages, setMessages] = useState([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [textInput, setTextInput] = useState('');
    const [sessionId, setSessionId] = useState(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    // Reset state when opened
    useEffect(() => {
        if (isOpen) {
            setViewState('idle');
            setMessages([]);
            setSessionId(null);
        }
    }, [isOpen]);

    const startListening = async () => {
        setViewState('listening');

        try {
            // Request microphone permission
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            // Create MediaRecorder
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());

                // Create audio blob
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

                // Send to backend
                await processAudioInput(audioBlob);
            };

            // Start recording
            mediaRecorder.start();

            // Auto-stop after 10 seconds (optional)
            setTimeout(() => {
                if (mediaRecorder.state === 'recording') {
                    mediaRecorder.stop();
                }
            }, 10000);

        } catch (error) {
            console.error('Error accessing microphone:', error);
            toast.error('Could not access microphone. Please check permissions.');
            setViewState('idle');
        }
    };

    const stopListening = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
    };

    const cancelListening = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
            audioChunksRef.current = [];
        }
        setViewState(messages.length > 0 ? 'conversation' : 'idle');
    };

    const appendBackendResponse = (data) => {
        if (data.session_id) {
            setSessionId(data.session_id);
        }
        const replyText =
            data.explanation_hindi ||
            data.explanation_english ||
            data.reasoning ||
            data.response_text;
        if (!replyText && !(data.cards?.length)) return;

        addMessage(
            'ai',
            replyText || '',
            data.cards || [],
            data.audio_base64
                ? { duration: data.audio_duration || 6, transcript: data.explanation_english || replyText, audioBase64: data.audio_base64 }
                : null,
            data.intent ? [data.intent] : data.context_used,
            data.explanation_english
        );
    };

    const processAudioInput = async (audioBlob) => {
        setIsProcessing(true);
        setViewState('conversation');

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');
            formData.append('farmer_id', getActiveFarmerId());
            if (sessionId) formData.append('session_id', sessionId);
            formData.append('enable_tts', 'true');

            const response = await apiFetch('/voice/process-audio', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Failed to process audio');
            }

            const data = await response.json();
            const userTranscript = data.transcription || data.user_input;
            if (userTranscript) {
                addMessage('user', userTranscript);
            }
            appendBackendResponse(data);
        } catch (error) {
            console.error('Error processing audio:', error);
            addMessage('ai', 'माफ़ करें, मुझे आपकी बात समझने में समस्या हुई। कृपया फिर से कोशिश करें।');
        } finally {
            setIsProcessing(false);
        }
    };

    const processTextInput = async (text) => {
        if (!text.trim()) return;

        setIsProcessing(true);
        setViewState('conversation');
        setTextInput('');
        addMessage('user', text);

        try {
            const response = await apiFetch('/voice/process', {
                method: 'POST',
                body: JSON.stringify({
                    hindi_text: text,
                    farmer_id: getActiveFarmerId(),
                    session_id: sessionId,
                    use_graph: true,
                    enable_tts: true,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to process text');
            }

            const data = await response.json();
            appendBackendResponse(data);
        } catch (error) {
            console.error('Error processing text:', error);
            addMessage('ai', 'माफ़ करें, मुझे आपकी बात समझने में समस्या हुई। कृपया फिर से कोशिश करें।');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleTextSubmit = (e) => {
        e.preventDefault();
        if (textInput.trim() && !isProcessing) {
            processTextInput(textInput);
        }
    };

    const addMessage = (type, text, cards = [], audio = null, context = null, transcript = null) => {
        setMessages(prev => [...prev, {
            type,
            text,
            cards,
            audio,
            transcript: transcript || audio?.transcript,
            context,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
    };

    if (!isOpen) return null;

    return (
        <div className="voice-interface-overlay" onClick={(e) => {
            if (e.target.className === 'voice-interface-overlay') onClose();
        }}>
            <div className="voice-interface-container" onClick={e => e.stopPropagation()}>
                {/* Top Bar */}
                <div className="top-bar">
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.12)', border: 'none', cursor: 'pointer', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Close voice assistant">
                        <X size={20} color="#FFFFFF" />
                    </button>
                    <span style={{ fontSize: '1.05rem', fontWeight: '700', fontFamily: 'var(--font-display)', letterSpacing: '-0.01em' }}>KisanMitra Voice</span>
                    <div style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={17} color="#FFFFFF" />
                    </div>
                </div>

                {/* Content Area */}
                {viewState === 'idle' && (
                    <IdleHome onMicClick={startListening} onQuickPrompt={processTextInput} />
                )}

                {viewState === 'listening' && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
                        <ListeningState onCancel={cancelListening} />
                        <button
                            onClick={stopListening}
                            style={{
                                padding: '12px 24px',
                                backgroundColor: '#2F6F3E',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '16px',
                                fontWeight: 'bold'
                            }}
                        >
                            बोलना बंद करें (Stop Speaking)
                        </button>
                    </div>
                )}

                {viewState === 'conversation' && (
                    <>
                        <ConversationView messages={messages} onQuickReply={processTextInput} />

                        {/* Text Input Area */}
                        <div style={{
                            padding: '16px',
                            borderTop: '1px solid #e0e0e0',
                            backgroundColor: 'white'
                        }}>
                            <form onSubmit={handleTextSubmit} style={{ display: 'flex', gap: '8px' }}>
                                <button
                                    type="button"
                                    onClick={startListening}
                                    disabled={isProcessing}
                                    title="Speak"
                                    style={{
                                        padding: '12px',
                                        backgroundColor: '#E8F5E9',
                                        color: '#2E7D32',
                                        border: 'none',
                                        borderRadius: '50%',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                >
                                    <Mic size={18} />
                                </button>
                                <input
                                    type="text"
                                    value={textInput}
                                    onChange={(e) => setTextInput(e.target.value)}
                                    placeholder="अपना सवाल टाइप करें... (Type your question...)"
                                    disabled={isProcessing}
                                    style={{
                                        flex: 1,
                                        padding: '12px 16px',
                                        border: '1px solid #ddd',
                                        borderRadius: '24px',
                                        fontSize: '14px',
                                        outline: 'none'
                                    }}
                                />
                                <button
                                    type="submit"
                                    disabled={isProcessing || !textInput.trim()}
                                    style={{
                                        padding: '12px 20px',
                                        backgroundColor: isProcessing || !textInput.trim() ? '#D4CEC0' : '#2F6F3E',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '24px',
                                        cursor: isProcessing || !textInput.trim() ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px'
                                    }}
                                >
                                    <Send size={18} />
                                    {isProcessing ? 'भेज रहे हैं...' : 'भेजें'}
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default VoiceInterface;
