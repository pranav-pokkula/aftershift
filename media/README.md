# Historical AFTERSHIFT product film

This directory preserves the original portfolio film sources. The submission walkthrough covers the [Endgame rewards workflow](../docs/endgame.md) and is in the private owner-review bundle.

**Prove what survives** follows a retirement notice through a synthetic routing portfolio. The browser capture starts in a fresh customer workspace, imports the sample manifest, and then moves into the isolated judge experience. The recorded judge run uses deterministic interpretation, catalog constraints and simulated provider adapters. The compatibility assertions execute against the adapters’ returned values. Filming preceded the later live-model comparison runs. The captured Evaluation Lab shows the deterministic result at filming time. See the repository’s evaluation results for subsequent model measurements.

## Edit and reproduce

The scene titles and narration live in [scenes.json](scenes.json). [timing.json](timing.json) records the measured scene lengths. The editable HyperFrames composition is [composition/index.html](composition/index.html). Its source generator is [compose.py](compose.py). The English caption track is [captions.srt](captions.srt). The [gallery](gallery) contains genuine desktop and mobile captures.

Run commands from the project root with the local application and PostgreSQL running. Use the repository lockfile for Playwright. For rendering, install HyperFrames CLI 0.8.146, Chromium, FFmpeg and FFprobe. The narrator uses a Python 3 environment with `kokoro-onnx` and `soundfile`. HyperFrames downloads its free Kokoro weights and voice data on its first synthesis. Set `HYPERFRAMES_BIN` to the CLI executable when it is outside the shell PATH.

```sh
node media/capture.mjs
node media/clip.mjs
HYPERFRAMES_PYTHON=/path/to/tts-venv/bin/python python3 media/narrate.py
bash media/render.sh
```

The checked-in clip in the composition is a slowed excerpt of the captured notice, source evidence and impact inspection. The extraction script reads measured interaction timestamps from the capture and trims the new footage with FFmpeg.

The historical film render and full-resolution narration are written to `.private/film/AFTERSHIFT.mp4` and `.private/film/narration.wav`. The raw capture is `.private/film/workflow.webm`. FFprobe metadata, representative frames and validation logs are in the same directory. Video publication and submission are reserved for the project owner.

## Sources and credits

- Original AFTERSHIFT UI, fictional software portfolio, storyboard, motion graphics, captions and script were developed for AFTERSHIFT, created and led by sole human participant Pranav Pokkula, with AI development and media assistance from ChatGPT and Codex. The recording shows a local browser session. The closing title links to the deployed application.
- Local narration uses the standard English `af_heart` voice from the Kokoro collection, generated through the HyperFrames CLI. Model weights carry the Apache 2.0 license. The supplied ONNX model and voice file come from the Kokoro ONNX distribution. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) · [Voice collection](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [ONNX distribution](https://github.com/thewh1teagle/kokoro-onnx)
- HyperFrames composes and renders the picture. Playwright records Chromium. FFmpeg normalizes narration, encodes audio and muxes the selectable captions. The film uses system typefaces. [HyperFrames](https://github.com/heygen-com/hyperframes) · [Playwright](https://playwright.dev/) · [FFmpeg](https://ffmpeg.org/)
