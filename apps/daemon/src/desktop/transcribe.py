#!/usr/bin/env python3
# Speech to text for the deck's mic, on the laptop. Loads the model once, then reads one JSON request per line
# ({"id", "audio": base64 of a webm/opus recording}) and answers {"id", "text"} or {"id", "error"}.
import base64, io, json, os, sys

os.environ.setdefault('HF_HUB_DISABLE_TELEMETRY', '1')
from faster_whisper import WhisperModel

model = WhisperModel(os.environ.get('CODEDECK_WHISPER_MODEL', 'small.en'), device='cpu', compute_type='int8')
print(json.dumps({'ready': True}), flush=True)

for line in sys.stdin:
    request = json.loads(line)
    try:
        audio = io.BytesIO(base64.b64decode(request['audio']))
        segments, _ = model.transcribe(audio, language='en', beam_size=1, vad_filter=True)
        reply = {'id': request['id'], 'text': ' '.join(s.text.strip() for s in segments).strip()}
    except Exception as err:
        reply = {'id': request['id'], 'error': str(err)}
    print(json.dumps(reply), flush=True)
