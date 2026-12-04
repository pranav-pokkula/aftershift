"""Check the finished film against the authored narration, subtitles and encoding."""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess

out = Path('.private/film')
film = out/'AFTERSHIFT.mp4'
def run(*args):
    return subprocess.check_output(args, text=True)
info = json.loads(run('ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(film)))
streams = {s['codec_type']:s for s in info['streams']}
video = streams['video']
audio = streams['audio']
assert (video['codec_name'], video['width'], video['height'], video['r_frame_rate']) == ('h264', 1920, 1080, '30/1')
assert audio['codec_name']=='aac' and streams['subtitle']['codec_name']=='mov_text'
timing = json.loads(Path('media/timing.json').read_text())
assert abs(float(info['format']['duration'])-sum(s['duration'] for s in timing)) < .10
assert abs(float(video['duration'])-float(audio['duration'])) < .10
extract = run('ffmpeg', '-v', 'error', '-i', str(film), '-map', '0:s:0', '-f', 'srt', '-')
expected = Path('media/captions.srt').read_text()
def cues(s):
    return [b.splitlines()[1:] for b in re.split(r'\n\s*\n',s.strip())]
assert cues(extract)==cues(expected)
levels=(out/'loudness.log').read_text().split('Summary:')[-1]
peak=float(re.search(r'Peak:\s+([-\d.]+) dBFS',levels)[1])
loudness=float(re.search(r'I:\s+([-\d.]+) LUFS',levels)[1])
assert peak < 0 and -22 < loudness < -12
report = {
    'durationSeconds':float(info['format']['duration']),
    'video':video['codec_name'],'dimensions':[video['width'],video['height']],
    'frames':int(video['nb_frames']),'frameRate':video['r_frame_rate'],
    'audio':audio['codec_name'],'sampleRateHz':int(audio['sample_rate']),
    'truePeakDbfs':peak,'integratedLufs':loudness,
    'captionCuesCompared':len(cues(extract)), 'fileSizeBytes':film.stat().st_size,
    'sha256':sha256(film.read_bytes()).hexdigest()
}
(out/'verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
