"""
Sarvam AI Speech-to-Text Module
Uses Sarvam AI's Saaras v3 for Hindi speech recognition.
No FFmpeg dependency — pure API-based transcription.
Fallback for Whisper when FFmpeg is unavailable.
"""

import os
import logging
import tempfile
from typing import Union, Optional

logger = logging.getLogger(__name__)


class SarvamSTT:
    """
    Speech-to-Text using Sarvam AI's Saaras v3 model.
    Optimized for Indian languages, especially Hindi.
    
    Advantages over Whisper:
    - No FFmpeg dependency
    - No local model download (API-based)
    - Better Hindi accuracy (trained on Indian languages)
    - Supports transcription, translation, verbatim, transliteration modes
    """
    
    SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
    
    def __init__(self, api_key: str = None, model: str = "saaras:v3"):
        """
        Initialize Sarvam STT.
        
        Args:
            api_key: Sarvam API key. If None, reads from SARVAM_API_KEY env var.
            model: Sarvam STT model (default: saaras:v3)
        """
        self.api_key = api_key or os.getenv("SARVAM_API_KEY", "").strip()
        if not self.api_key:
            raise ValueError(
                "Sarvam API key not found. Set SARVAM_API_KEY in your .env file.\n"
                "Get a key at: https://dashboard.sarvam.ai/"
            )
        self.model = model
        self._client = None
        logger.info(f"✅ Sarvam STT initialized (model: {self.model})")
    
    def _get_client(self):
        """Lazy-load the Sarvam client."""
        if self._client is None:
            try:
                from sarvamai import SarvamAI
                self._client = SarvamAI(api_subscription_key=self.api_key)
                logger.info("✅ Sarvam AI client initialized")
            except ImportError:
                logger.warning("sarvamai package not installed, falling back to HTTP")
                self._client = "http"
        return self._client
    
    def transcribe(
        self,
        audio_data: Union[str, bytes],
        language: str = "hi-IN",
        mode: str = "transcribe"
    ) -> str:
        """
        Transcribe audio to text using Sarvam AI.
        
        Args:
            audio_data: Audio file path or bytes
            language: Language code (default: hi-IN for Hindi)
            mode: Output mode - one of:
                - "transcribe": Original language text
                - "translate": Translate to English
                - "verbatim": Word-for-word transcription
                - "translit": Romanization
                - "codemix": Mixed script output
        
        Returns:
            Transcribed text
        """
        client = self._get_client()
        
        if isinstance(client, str) and client == "http":
            return self._transcribe_http(audio_data, language, mode)
        
        try:
            # Use SDK
            if isinstance(audio_data, str):
                # File path
                with open(audio_data, "rb") as f:
                    response = client.speech_to_text.transcribe(
                        file=f,
                        model=self.model,
                        mode=mode
                    )
            else:
                # Bytes
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    tmp.write(audio_data)
                    tmp_path = tmp.name
                try:
                    with open(tmp_path, "rb") as f:
                        response = client.speech_to_text.transcribe(
                            file=f,
                            model=self.model,
                            mode=mode
                        )
                finally:
                    os.unlink(tmp_path)
            
            # Extract text from response
            transcript = getattr(response, "transcript", None) or str(response)
            transcript = transcript.strip()
            logger.info(f"✅ Sarvam transcription: {transcript[:100]}...")
            return transcript
            
        except Exception as e:
            logger.error(f"❌ Sarvam STT error: {e}")
            raise
    
    def _transcribe_http(
        self,
        audio_data: Union[str, bytes],
        language: str,
        mode: str
    ) -> str:
        """Fallback: Direct HTTP API call if SDK not installed."""
        import requests
        
        headers = {
            "api-subscription-key": self.api_key,
        }
        
        if isinstance(audio_data, str):
            with open(audio_data, "rb") as f:
                files = {"file": ("audio.wav", f, "audio/wav")}
                data = {"model": self.model, "language_code": language, "mode": mode}
                resp = requests.post(self.SARVAM_STT_URL, headers=headers, files=files, data=data, timeout=30)
        else:
            files = {"file": ("audio.wav", audio_data, "audio/wav")}
            data = {"model": self.model, "language_code": language, "mode": mode}
            resp = requests.post(self.SARVAM_STT_URL, headers=headers, files=files, data=data, timeout=30)
        
        resp.raise_for_status()
        result = resp.json()
        transcript = result.get("transcript", "")
        logger.info(f"✅ Sarvam HTTP transcription: {transcript[:100]}...")
        return transcript
    
    def transcribe_from_file(self, audio_file_path: str) -> str:
        """Transcribe from audio file."""
        return self.transcribe(audio_file_path, language="hi-IN", mode="transcribe")
    
    def transcribe_from_bytes(self, audio_bytes: bytes) -> str:
        """Transcribe from audio bytes."""
        return self.transcribe(audio_bytes, language="hi-IN", mode="transcribe")
    
    def transcribe_and_translate(self, audio_data: Union[str, bytes]) -> str:
        """Transcribe audio and translate to English."""
        return self.transcribe(audio_data, language="hi-IN", mode="translate")


# Singleton instance
_sarvam_stt = None

def get_sarvam_stt(api_key: str = None) -> SarvamSTT:
    """
    Get or create Sarvam STT instance.
    
    Args:
        api_key: Optional API key (uses env var if not provided)
    
    Returns:
        SarvamSTT instance
    """
    global _sarvam_stt
    if _sarvam_stt is None:
        _sarvam_stt = SarvamSTT(api_key=api_key)
    return _sarvam_stt
