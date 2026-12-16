"""
Voice Pipeline Test Script
Tests both STT (Whisper) and TTS (Sarvam AI) independently.
Run from Backend/ directory: python -m test_voice_pipeline
"""

import os
import sys
import tempfile
import struct
import math
import io

# Fix Windows console encoding (cp1252 → UTF-8)
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

# Ensure 'Backend' package is importable
# This file lives at Backend/tests/test_voice_pipeline.py
# backend_dir = Backend/  (parent of tests/)
# project_root = parent of Backend/ (the workspace root)
tests_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(tests_dir)  # Backend/
project_root = os.path.dirname(backend_dir)  # parent of Backend/
sys.path.insert(0, project_root)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_dir, ".env"))


def generate_test_wav(filepath: str, duration_seconds: float = 2.0, sample_rate: int = 16000):
    """Generate a simple sine wave WAV file for testing STT."""
    num_samples = int(sample_rate * duration_seconds)
    frequency = 440  # A4 note
    amplitude = 16000

    # WAV header
    num_channels = 1
    bits_per_sample = 16
    byte_rate = sample_rate * num_channels * bits_per_sample // 8
    block_align = num_channels * bits_per_sample // 8
    data_size = num_samples * block_align

    with open(filepath, "wb") as f:
        # RIFF header
        f.write(b"RIFF")
        f.write(struct.pack("<I", 36 + data_size))
        f.write(b"WAVE")
        # fmt chunk
        f.write(b"fmt ")
        f.write(struct.pack("<I", 16))  # chunk size
        f.write(struct.pack("<H", 1))   # PCM
        f.write(struct.pack("<H", num_channels))
        f.write(struct.pack("<I", sample_rate))
        f.write(struct.pack("<I", byte_rate))
        f.write(struct.pack("<H", block_align))
        f.write(struct.pack("<H", bits_per_sample))
        # data chunk
        f.write(b"data")
        f.write(struct.pack("<I", data_size))
        for i in range(num_samples):
            sample = int(amplitude * math.sin(2 * math.pi * frequency * i / sample_rate))
            f.write(struct.pack("<h", sample))

    print(f"  ✅ Generated test WAV: {filepath} ({duration_seconds}s, {sample_rate}Hz)")


def test_ffmpeg():
    """Test that FFmpeg is available."""
    print("\n" + "=" * 60)
    print("TEST 1: FFmpeg Availability")
    print("=" * 60)

    import subprocess
    try:
        result = subprocess.run(
            ["ffmpeg", "-version"],
            capture_output=True, text=True, timeout=5
        )
        version_line = result.stdout.split("\n")[0] if result.stdout else "Unknown"
        print(f"  ✅ FFmpeg found: {version_line}")
        return True
    except (FileNotFoundError, subprocess.TimeoutExpired) as e:
        print(f"  ❌ FFmpeg NOT found: {e}")
        print("  Install with: winget install ffmpeg")
        return False


def test_whisper_stt():
    """Test Whisper STT pipeline."""
    print("\n" + "=" * 60)
    print("TEST 2: Whisper STT (Speech-to-Text)")
    print("=" * 60)

    try:
        from Backend.Voice_agent.input_processing.speech_to_text import WhisperSTT

        # Generate test audio
        test_wav = os.path.join(tempfile.gettempdir(), "test_stt.wav")
        generate_test_wav(test_wav, duration_seconds=2.0)

        print("  🔄 Loading Whisper model (this may take a moment on first run)...")
        stt = WhisperSTT(model_name="base")
        print(f"  ✅ Whisper model loaded: {stt.model_name}")

        print("  🔄 Transcribing test audio...")
        result = stt.transcribe(test_wav, language=None)  # Auto-detect
        print(f"  ✅ Transcription result: '{result}'")
        print(f"  ℹ️  (Sine wave audio → Whisper may return empty or noise text, that's OK)")

        # Cleanup
        os.unlink(test_wav)
        return True

    except RuntimeError as e:
        if "FFmpeg" in str(e):
            print(f"  ❌ FFmpeg required: {e}")
        else:
            print(f"  ❌ Runtime error: {e}")
        return False
    except Exception as e:
        print(f"  ❌ Whisper STT failed: {e}")
        return False


def test_sarvam_tts():
    """Test Sarvam AI TTS pipeline."""
    print("\n" + "=" * 60)
    print("TEST 3: Sarvam TTS (Text-to-Speech)")
    print("=" * 60)

    sarvam_key = os.getenv("SARVAM_API_KEY", "").strip()
    if not sarvam_key:
        print("  ❌ SARVAM_API_KEY not set in .env")
        return False

    print(f"  ✅ SARVAM_API_KEY found (starts with: {sarvam_key[:8]}...)")

    try:
        from Backend.Voice_agent.output_processing import SarvamTTS

        tts = SarvamTTS(api_key=sarvam_key)
        print(f"  ✅ Sarvam TTS initialized (model: {tts.model}, voice: {tts.default_voice})")

        # Test with Hindi text
        test_text = "नमस्ते किसान भाई, आपकी फसल स्वस्थ है।"
        print(f"  🔄 Synthesizing: '{test_text}'")

        audio_bytes = tts.synthesize(test_text, language="hi-IN", voice="anushka")
        print(f"  ✅ Audio generated: {len(audio_bytes)} bytes")

        # Save to file for verification
        output_path = os.path.join(tempfile.gettempdir(), "test_tts_output.wav")
        with open(output_path, "wb") as f:
            f.write(audio_bytes)
        print(f"  ✅ Audio saved to: {output_path}")
        print(f"  ℹ️  You can play this file to verify the Hindi speech output")

        # Test base64 output (used in API responses)
        b64_audio = tts.synthesize_to_base64(test_text, language="hi-IN")
        print(f"  ✅ Base64 audio: {len(b64_audio)} chars (this is what the API returns)")

        return True

    except Exception as e:
        print(f"  ❌ Sarvam TTS failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_sarvam_tts_hindi_2():
    """Test Sarvam TTS with another Hindi sentence."""
    print("\n" + "=" * 60)
    print("TEST 4: Sarvam TTS — Second Hindi Input")
    print("=" * 60)

    try:
        from Backend.Voice_agent.output_processing import SarvamTTS

        tts = SarvamTTS()
        test_text = "आपकी गेहूं की फसल अच्छी है। कल सुबह पानी दें।"
        print(f"  🔄 Synthesizing: '{test_text}'")

        audio_bytes = tts.synthesize(test_text, language="hi-IN", voice="abhilash")
        print(f"  ✅ Audio generated ({len(audio_bytes)} bytes) with male voice 'abhilash'")
        return True

    except Exception as e:
        print(f"  ❌ Hindi TTS test 2 failed: {e}")
        return False


def main():
    print("╔══════════════════════════════════════════════════════════╗")
    print("║     KisaanMitra Voice Pipeline Test Suite               ║")
    print("║     STT: Whisper  |  TTS: Sarvam AI                    ║")
    print("╚══════════════════════════════════════════════════════════╝")

    results = {}

    # Test 1: FFmpeg
    results["FFmpeg"] = test_ffmpeg()

    # Test 2: Whisper STT (only if FFmpeg is available)
    if results["FFmpeg"]:
        results["Whisper STT"] = test_whisper_stt()
    else:
        print("\n  ⏭️  Skipping Whisper STT (FFmpeg not available)")
        results["Whisper STT"] = False

    # Test 3: Sarvam TTS Hindi
    results["Sarvam TTS (Hindi)"] = test_sarvam_tts()

    # Test 4: Sarvam TTS Hindi (male voice)
    if results["Sarvam TTS (Hindi)"]:
        results["Sarvam TTS (Hindi 2)"] = test_sarvam_tts_hindi_2()
    else:
        results["Sarvam TTS (Hindi 2)"] = False

    # Summary
    print("\n" + "=" * 60)
    print("TEST RESULTS SUMMARY")
    print("=" * 60)
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"  {status}  {test_name}")

    all_passed = all(results.values())
    print(f"\n  {'🎉 All tests passed!' if all_passed else '⚠️  Some tests failed.'}")
    print("=" * 60)

    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
