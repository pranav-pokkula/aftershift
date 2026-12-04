"""Build the editable 1080p HyperFrames timeline from measured narration cues."""
from html import escape
import json
from pathlib import Path
root = Path('media')
scene_list = json.loads((root/'scenes.json').read_text())
timing = json.loads((root/'timing.json').read_text())
total = round(timing[-1]['start'] + timing[-1]['duration'], 4)
if [s['id'] for s in scene_list] != [s['id'] for s in timing]:
    raise ValueError('Regenerate narration timing after changing scene order.')
def logo():
    return '<svg width="54" height="48" viewBox="0 0 36 33" aria-hidden="true"><path fill="currentColor" d="m1 28 10-23h6L7 28z M11 28l10-23h6L17 28z M21 28l7-16 7 16z"/></svg>'
def diagram():
    return '''<div class="diagram" aria-label="Illustration of two applications sharing Aster Route">
    <svg viewBox="0 0 790 480" width="790" height="480" aria-hidden="true"><g fill="none" stroke="#628269" stroke-width="4"><path d="M60 110 H230 Q260 110 275 140 L324 215 Q340 240 370 240 H481"/><path d="M60 365 H230 Q260 365 275 337 L324 264 Q339 240 370 240"/><path stroke="#DC8175" stroke-dasharray="12 9" d="M481 240 H712"/></g><g stroke="#c3b17a" stroke-width="3" fill="#152720"><rect x="38" y="88" width="44" height="44" transform="rotate(45 60 110)"/><rect x="38" y="343" width="44" height="44" transform="rotate(45 60 365)"/></g><circle fill="#DC8175" cx="710" cy="240" r="14"/></svg>
    <span class="d1">Folio Desk</span><span class="d2">Postbox</span><span class="d3">Aster Route v1</span></div>'''
blocks = []
for index,(scene,clock) in enumerate(zip(scene_list,timing)):
    ident = scene['id']
    start = round(clock['start'],4)
    length = round(clock['duration'],4)
    heading = escape(scene['title'])
    note = escape(scene['note'])
    tag = escape(scene['label'])
    special = ident in ('opening','closing')
    tracked = ' class="clip scene '+ident+'" data-track-index="1"'
    head = f'<div class="topline"><span class="brand">{logo()}AFTERSHIFT</span><span>Dependency continuity</span></div>'
    if special:
        graphic = diagram() if ident=='opening' else '<div class="end-brand">'+logo()+'</div>'
        text = f'<div class="editorial"><p class="kicker">{tag}</p><h1>{heading}</h1><p class="sub">{note}</p></div>{graphic}'
    else:
        text = f'<div class="heading"><p class="kicker">{tag}</p><h1>{heading}</h1></div><div class="case"><img src="assets/{ident}.jpg" alt="{tag} captured in the running application"></div><div class="foot"><span class="marker"></span>{note}</div>'
    blocks.append(f'<section id="s-{ident}"{tracked} data-start="{start}" data-duration="{length}" style="--begin:{start}s">{head}{text}</section>')
# A slowed extract of the recorded browser interaction plays as the source evidence is discussed.
blocks.append('<video id="notice-footage" class="clip screen-recording" data-track-index="2" data-start="49" data-duration="4.5" muted playsinline preload="auto" src="assets/notice-walkthrough.mp4"></video>')
css = '''
*{box-sizing:border-box}html,body{margin:0;width:1920px;height:1080px;background:#101713;color:#f1eee2;font-family:Arial,sans-serif}#root,.scene{width:1920px;height:1080px;position:absolute;inset:0;overflow:hidden}.scene{background:radial-gradient(ellipse at 74% 55%,#203328 0%,#17251f 40%,#101814 83%);color:#f1eee2}.topline{position:absolute;top:55px;left:100px;right:100px;height:65px;display:flex;align-items:flex-start;justify-content:space-between;border-bottom:1px solid #536459;font:21px Menlo,monospace;letter-spacing:1px;color:#cbd0c6}.brand{display:flex;align-items:center;gap:15px;font:700 28px Arial,sans-serif;letter-spacing:4px}.brand svg{width:40px;height:33px;color:#c3b17a}.heading{position:absolute;top:157px;left:100px;right:100px}.kicker{margin:0;color:#c3b17a;font:22px Menlo,monospace;letter-spacing:2px;text-transform:uppercase}h1{font:normal 83px/1.04 Georgia,serif;letter-spacing:-4px;margin:17px 0 0}.case{position:absolute;top:300px;bottom:115px;left:100px;right:100px;display:flex;align-items:center;justify-content:center;background-color:#121c17;background-image:radial-gradient(#354238 .95px,transparent .95px);background-size:18px 18px;border:1px solid #48594d;border-radius:10px;padding:26px 45px}.case img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;box-shadow:0 20px 38px #07110a70}.foot{position:absolute;bottom:58px;left:100px;color:#d4dbcd;font:23px Menlo,monospace;display:flex;gap:15px;align-items:center}.marker{height:9px;width:9px;background:#c3b17a;transform:rotate(45deg)}.editorial{position:absolute;left:100px;top:315px;width:800px}.editorial h1{font-size:150px;letter-spacing:-8px;line-height:.98;max-width:790px}.sub{font-size:38px;line-height:1.4;color:#d1d6ca;max-width:730px}.diagram{position:absolute;top:290px;right:110px;width:790px;height:480px}.diagram span{position:absolute;font:24px Menlo,monospace}.d1{top:46px;left:38px}.d2{top:403px;left:38px}.d3{top:176px;right:12px;color:#e29e93}.closing{background:#eae7da;color:#18372a}.closing .topline{color:#18372a;border-color:#9da89a}.closing .brand svg,.closing .kicker{color:#516446}.closing .sub{color:#284c39;font:36px Menlo,monospace}.end-brand{position:absolute;left:1160px;top:335px;color:#264b37}.end-brand svg{width:425px;height:355px}.editorial,.heading{animation:reveal .65s ease-out var(--begin) both}.case{animation:easein .85s ease-out var(--begin) both}.diagram{animation:easein 1.2s ease-out var(--begin) both}@keyframes reveal{from{transform:translateY(15px)}to{transform:translateY(0)}}@keyframes easein{from{transform:translateY(9px) scale(.985)}to{transform:translateY(0) scale(1)}}.scene{visibility:hidden}.screen-recording{position:absolute;width:1550px;height:608px;left:185px;top:328px;object-fit:contain;background:#121c17}
'''
# Clip visibility is explicitly driven by the runtime on seek and play.
script='''const scenes = Array.from(document.querySelectorAll('.scene'));
const length = Number(document.querySelector('#root').dataset.duration);
let time = 0;
function seek(seconds) {
  time = Math.max(0, Math.min(length - 0.00001, seconds));
  document.querySelector('#s-notice .case img').style.opacity = time >= 49 && time < 53.5 ? '0' : '1';
  for (const [index, el] of scenes.entries()) {
    const start = Number(el.dataset.start);
    const end = index+1<scenes.length ? Number(scenes[index+1].dataset.start) : length;
    el.style.visibility = time >= start && time < end ? 'visible' : 'hidden';
  }
  return timeline;
}
const timeline = {duration:()=>length, totalDuration:()=>length, time:()=>time,
  seek, pause:()=>timeline, play:()=>timeline,
  totalTime(seconds){return seconds === undefined ? time : seek(seconds)}
};
window.__timelines = window.__timelines || {};
window.__timelines.root = timeline;
seek(0);'''
html = f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Aftershift — Prove what survives</title><style>{css}</style></head><body><main id="root" data-width="1920" data-height="1080" data-fps="30" data-start="0" data-duration="{total}" data-composition-id="root">{"".join(blocks)}</main><script>{script}</script></body></html>'
(root/'composition/index.html').write_text(html+'\n')
print(f'Built {len(scene_list)} scenes across {total}s')
