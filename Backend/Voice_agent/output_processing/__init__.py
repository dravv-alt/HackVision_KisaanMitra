"""
Sarvam AI Text-to-Speech Module
Uses Sarvam AI's Bulbul v2 for Hindi speech synthesis.
Fills the MISSING TTS gap — the voice-first app can now speak back in Hindi.
"""

import os
import base64
import logging
import tempfile
from typing import Optional

logger = logging.getLogger(__name__)


class SarvamTTS:
    """
    Text-to-Speech using Sarvam AI's Bulbul v2 model.
    Generates natural-sounding Hindi speech from text.
    
    This fills a critical gap — KisaanMitra is a "voice-first" app
    but previously had NO text-to-speech capability. Responses were text-only.
    """
    
    SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
    
    # Available voices (from Sarvam API)
    VOICES = {
        "anushka": "Female",
        "manisha": "Female",
        "vidya": "Female",
        "arya": "Female",
        "priya": "Female",
        "neha": "Female",
        "shreya": "Female",
        "kavya": "Female",
        "abhilash": "Male",
        "karun": "Male",
        "hitesh": "Male",
        "aditya": "Male",
        "rahul": "Male",
        "amit": "Male",
        "dev": "Male",
    }
    
    def __init__(
        self,
        api_key: str = None,
        model: str = "bulbul:v2",
        default_voice: str = "anushka"
    ):
        """
        Initialize Sarvam TTS.
        
        Args:
            api_key: Sarvam API key. If None, reads from SARVAM_API_KEY env var.
            model: Sarvam TTS model (default: bulbul:v2)
            default_voice: Default voice preset
        """
        self.api_key = api_key or os.getenv("SARVAM_API_KEY", "").strip()
        if not self.api_key:
            raise ValueError(
                "Sarvam API key not found. Set SARVAM_API_KEY in your .env file.\n"
                "Get a key at: https://dashboard.sarvam.ai/"
            )
        self.model = model
        self.default_voice = default_voice
        self._client = None
        logger.info(f"✅ Sarvam TTS initialized (model: {self.model}, voice: {self.default_voice})")
    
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
    
    def synthesize(
        self,
        text: str,
        language: str = "hi-IN",
        voice: str = None,
        output_format: str = "wav"
    ) -> bytes:
        """
        Convert text to speech audio.
        
        Args:
            text: Text to speak (Hindi or English)
            language: Language code (default: hi-IN)
            voice: Voice preset (default: uses self.default_voice)
            output_format: Audio format - "wav" or "mp3"
        
        Returns:
            Audio data as bytes
        """
        voice = voice or self.default_voice
        
        try:
            return self._synthesize_http(text, language, voice, output_format)
        except Exception as e:
            logger.error(f"❌ Sarvam TTS error: {e}")
            raise
    
    def _synthesize_http(
        self,
        text: str,
        language: str,
        voice: str,
        output_format: str
    ) -> bytes:
        """Direct HTTP API call for TTS."""
        import requests
        
        headers = {
            "api-subscription-key": self.api_key,
            "Content-Type": "application/json"
        }
        
        payload = {
            "inputs": [text],
            "target_language_code": language,
            "speaker": voice,
            "model": self.model,
        }
        
        resp = requests.post(
            self.SARVAM_TTS_URL,
            headers=headers,
            json=payload,
            timeout=30
        )
        resp.raise_for_status()
        result = resp.json()
        
        # Response contains base64-encoded audio
        audios = result.get("audios", [])
        if not audios:
            raise ValueError("No audio returned from Sarvam TTS")
        
        audio_b64 = audios[0]
        audio_bytes = base64.b64decode(audio_b64)
        
        logger.info(f"✅ Sarvam TTS generated {len(audio_bytes)} bytes of audio")
        return audio_bytes
    
    def synthesize_to_file(
        self,
        text: str,
        output_path: str,
        language: str = "hi-IN",
        voice: str = None
    ) -> str:
        """
        Convert text to speech and save to file.
        
        Args:
            text: Text to speak
            output_path: Path to save audio file
            language: Language code
            voice: Voice preset
        
        Returns:
            Path to saved audio file
        """
        audio_bytes = self.synthesize(text, language, voice)
        
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        with open(output_path, "wb") as f:
            f.write(audio_bytes)
        
        logger.info(f"✅ Audio saved to: {output_path}")
        return output_path
    
    def synthesize_to_base64(
        self,
        text: str,
        language: str = "hi-IN",
        voice: str = None
    ) -> str:
        """
        Convert text to speech and return as base64 string.
        Useful for sending audio directly in API responses.
        
        Args:
            text: Text to speak
            language: Language code
            voice: Voice preset
        
        Returns:
            Base64-encoded audio string
        """
        audio_bytes = self.synthesize(text, language, voice)
        return base64.b64encode(audio_bytes).decode("utf-8")


# Singleton instance
_sarvam_tts = None

def get_sarvam_tts(api_key: str = None) -> SarvamTTS:
    """
    Get or create Sarvam TTS instance.
    
    Args:
        api_key: Optional API key (uses env var if not provided)
    
    Returns:
        SarvamTTS instance
    """
    global _sarvam_tts
    if _sarvam_tts is None:
        _sarvam_tts = SarvamTTS(api_key=api_key)
    return _sarvam_tts
