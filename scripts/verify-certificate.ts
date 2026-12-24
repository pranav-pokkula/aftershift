import { readFileSync, statSync } from "node:fs";
import { verifyCertificate } from "../lib/compiler/certificate";
const file = process.argv[2];
if (!file || statSync(file).size > 200000)
  throw Error("Supply one certificate under 200 KB");
verifyCertificate(JSON.parse(readFileSync(file, "utf8")))
  .then((stage) =>
    console.log("Consistent with bundled HTTP evidence · " + stage),
  )
  .catch(() => {
    console.error("Evidence mismatch");
    process.exitCode = 1;
  });
