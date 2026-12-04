import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Capture markers are measured after each assertion and screenshot have settled.
const markers = JSON.parse(readFileSync(".private/film/capture.json", "utf8"));
const stamp = (id) => {
  const point = markers.find((mark) => mark.id === id);
  if (!point) throw Error("Missing capture marker for " + id);
  return point.timeSeconds;
};
const begin = Math.max(0, stamp("notice") - 0.47);
const duration = stamp("impact") + 0.23 - begin;
execFileSync(
  "ffmpeg",
  [
    "-v",
    "error",
    "-y",
    "-ss",
    String(begin),
    "-t",
    String(duration),
    "-i",
    ".private/film/workflow.webm",
    "-vf",
    "setpts=" + 4.6 / duration + "*PTS,fps=30",
    "-an",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-t",
    "4.5",
    "-movflags",
    "+faststart",
    "media/composition/assets/notice-walkthrough.mp4",
  ],
  { stdio: "inherit" },
);
