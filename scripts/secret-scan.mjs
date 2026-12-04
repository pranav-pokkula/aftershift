import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
const secret =
  /(?:-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|\b(?:ghp_|github_pat_|AIzaSy|sk-proj-)[A-Za-z0-9_-]{25,}|postgres(?:ql)?:\/\/[^\s/:]+:[^\s/@]+@(?!127\.0\.0\.1|localhost))/;
const bad = files.filter((file) => {
  const data = readFileSync(file);
  return !data.includes(0) && secret.test(data.toString("utf8"));
});
console.log(
  "Inspected " +
    files.length +
    " public-source files. Flagged paths: " +
    JSON.stringify(bad),
);
if (bad.length) process.exitCode = 1;
