import { timingSafeEqual, createHash } from "node:crypto";
import { readRadar } from "../../../lib/radar";
import { recoverInvestigations } from "../../../lib/store";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const hash = (s: string) => createHash("sha256").update(s).digest();
export async function GET(request: Request) {
  if (
    !process.env.CRON_SECRET ||
    !timingSafeEqual(
      hash(request.headers.get("authorization") ?? ""),
      hash("Bearer " + process.env.CRON_SECRET),
    )
  )
    return new Response(null, { status: 401 });
  const [scan, jobs] = await Promise.all([
    readRadar(),
    recoverInvestigations(),
  ]);
  return Response.json(
    { sourcesUnavailable: scan.failed, records: scan.events.length, jobs },
    { headers: { "Cache-Control": "no-store" } },
  );
}
