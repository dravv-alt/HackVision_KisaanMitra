"""
Voice Agent API Router
Handles text and audio inputs for the conversational farming assistant.
Uses Sarvam AI for STT/TTS (Hindi-optimized, no FFmpeg needed).
Falls back to Whisper STT if Sarvam is unavailable.
"""

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional
from pydantic import BaseModel
import os
import shutil
import logging

from Backend.api.dependencies import get_db_client, get_current_user
from Backend.Voice_agent.core.agent import get_voice_agent

logger = logging.getLogger(__name__)

router = APIRouter()

class VoiceTextRequest(BaseModel):
    """Request model for text-based voice agent input"""
    hindi_text: str
    farmer_id: Optional[str] = None
    session_id: Optional[str] = None
    use_graph: bool = True  # Use LangGraph orchestration by default
    enable_tts: bool = False  # Whether to generate audio response

@router.post("/voice/process")
async def process_voice_input(
    request: VoiceTextRequest,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Process text input for the conversational voice agent.
    
    Request body:
    {
        "hindi_text": "मेरी फसल में बीमारी है",
        "farmer_id": "F001",  // optional
        "session_id": "abc123",  // optional
        "use_graph": false,  // optional - use LangGraph orchestration
        "enable_tts": false  // optional - generate Hindi audio response
    }
    """
    try:
        # Resolve Farmer ID
        fid = request.farmer_id or current_user.get("id", "F001")
        sid = request.session_id
        
        # Initialize Agent
        agent = get_voice_agent(db_client=db_client)
        
        # Process through Agent
        response = agent.process_input(
            hindi_text=request.hindi_text,
            farmer_id=fid,
            session_id=sid,
            use_graph=request.use_graph
        )
        
        response_dict = response.to_dict()
        
        # Generate TTS audio if requested
        if request.enable_tts:
            response_dict["audio_base64"] = _generate_tts_audio(response_dict)
        
        return response_dict
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/voice/process-audio")
async def process_audio_input(
    audio: UploadFile = File(...),
    farmer_id: Optional[str] = None,
    session_id: Optional[str] = None,
    use_graph: bool = True,
    enable_tts: bool = False,
    db_client = Depends(get_db_client),
    current_user = Depends(get_current_user)
):
    """
    Process audio input for the conversational voice agent.
    Upload an audio file (wav, mp3, m4a, webm, etc.) and it will be transcribed.
    
    Uses Sarvam AI STT (Hindi-optimized, no FFmpeg needed).
    Falls back to Whisper STT if Sarvam is unavailable.
    """
    temp_path = None
    try:
        # Save temp file
        temp_dir = "temp_voice"
        os.makedirs(temp_dir, exist_ok=True)
        temp_path = os.path.join(temp_dir, audio.filename or "input.wav")
        
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        
        # Transcribe — try Sarvam first (no FFmpeg needed), then Whisper
        hindi_text = _transcribe_audio(temp_path)
        
        # Cleanup temp file
        os.remove(temp_path)
        temp_path = None
        
        # Resolve Farmer ID
        fid = farmer_id or current_user.get("id", "F001")
        
        # Initialize Agent
        agent = get_voice_agent(db_client=db_client)
        
        # Process through Agent
        response = agent.process_input(
            hindi_text=hindi_text,
            farmer_id=fid,
            session_id=session_id,
            use_graph=use_graph
        )
        
        response_dict = response.to_dict()
        response_dict["transcription"] = hindi_text
        
        # Generate TTS audio if requested
        if enable_tts:
            response_dict["audio_base64"] = _generate_tts_audio(response_dict)
        
        return response_dict
        
    except Exception as e:
        # Clean up temp file on error
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voice/tts")
async def text_to_speech(
    text: str,
    language: str = "hi-IN",
    voice: str = "anushka"
):
    """
    Convert text to Hindi speech using Sarvam AI TTS.
    Returns base64-encoded audio.
    
    Query params:
    - text: The text to speak (Hindi or English)
    - language: Language code (default: hi-IN)
    - voice: Voice preset - meera, pavithra, arvind, karthik
    """
    try:
        from Backend.Voice_agent.output_processing import get_sarvam_tts
        tts = get_sarvam_tts()
        audio_b64 = tts.synthesize_to_base64(text, language=language, voice=voice)
        return {
            "success": True,
            "audio_base64": audio_b64,
            "format": "wav",
            "voice": voice,
            "text": text
        }
    except ImportError:
        raise HTTPException(status_code=501, detail="TTS not available — sarvamai package required")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")


def _transcribe_audio(audio_path: str) -> str:
    """
    Transcribe audio file to Hindi text using Whisper STT.
    Requires FFmpeg to be installed on the system.
    """
    try:
        from Backend.Voice_agent.input_processing.speech_to_text import WhisperSTT
        stt = WhisperSTT()
        result = stt.transcribe(audio_path, language="hi")
        logger.info(f"✅ Whisper transcription: {result[:100]}...")
        return result
    except Exception as e:
        logger.error(f"❌ Whisper STT failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Speech transcription failed: {e}. "
                   f"Ensure FFmpeg is installed (choco install ffmpeg / winget install ffmpeg)."
        )


def _generate_tts_audio(response_dict: dict) -> Optional[str]:
    """
    Generate TTS audio from the Hindi explanation in the response.
    Returns base64-encoded audio, or None if TTS fails.
    """
    try:
        from Backend.Voice_agent.output_processing import get_sarvam_tts
        
        # Get the Hindi explanation from the response
        hindi_text = response_dict.get("hindi_explanation", "")
        if not hindi_text:
            # Try alternative keys
            hindi_text = response_dict.get("explanation", {}).get("hindi", "")
        
        if not hindi_text:
            return None
        
        tts = get_sarvam_tts()
        audio_b64 = tts.synthesize_to_base64(hindi_text, language="hi-IN")
        return audio_b64
        
    except Exception as e:
        logger.warning(f"⚠️ TTS generation failed (non-fatal): {e}")
        return None
