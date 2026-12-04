"""Generate locally voiced caption cues using the HyperFrames Kokoro CLI."""
from pathlib import Path
import hashlib, json, os, subprocess, wave

work = Path('.private/film/voice')
work.mkdir(parents=True, exist_ok=True)
script = json.loads(Path('media/scenes.json').read_text())
cli = os.environ.get('HYPERFRAMES_BIN', 'hyperframes')
voice = 'af_heart'
cursor = 0
rate = 24000
samples = []
cues = []
def pad(seconds):
    global cursor
    length = round(seconds * rate)
    samples.append(bytes(length * 2))
    cursor += length
for scene in script:
    scene['start'] = cursor / rate
    pad(.42)
    for line in scene['lines']:
        digest = hashlib.sha256((voice + line).encode()).hexdigest()[:16]
        out = work / (digest + '.wav')
        if not out.is_file():
            subprocess.run([cli, 'tts', line, '--voice', voice, '--speed', '1.06', '-o', str(out)], check=True, stdout=subprocess.DEVNULL, env={**os.environ, 'HYPERFRAMES_NO_TELEMETRY':'1'})
        with wave.open(str(out)) as wav:
            assert (wav.getframerate(), wav.getsampwidth(), wav.getnchannels()) == (rate, 2, 1)
            begin = cursor/rate
            cursor += wav.getnframes()
            samples.append(wav.readframes(wav.getnframes()))
        cues.append((begin, cursor/rate, line))
        pad(.22)
    pad(.58)
    scene['duration'] = cursor/rate - scene['start']
    print(scene['id'], round(scene['duration'],2), flush=True)
with wave.open('.private/film/narration.wav', 'wb') as wav:
    wav.setparams((1,2,rate,0,'NONE','not compressed'))
    wav.writeframes(b''.join(samples))
def ts(seconds):
    ms = round(seconds * 1000)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
Path('media/captions.srt').write_text('\n'.join(f'{n}\n{ts(start)} --> {ts(end)}\n{line}\n' for n,(start,end,line) in enumerate(cues,1)))
Path('media/timing.json').write_text(json.dumps([{k:s[k] for k in ('id','start','duration')} for s in script],indent=2)+'\n')
