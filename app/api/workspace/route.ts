import { storageCode } from "../../../lib/postgres";
import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  envelope,
  getView,
  mutate,
  openSession,
  removeSession,
  runForSession,
} from "../../../lib/store";
import { UserError } from "../../../lib/workflow";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
function sessionCookie(kind: string | null) {
  return kind === "customer" ? "aftershift_customer" : "aftershift_session";
}
function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
function fail(e: unknown) {
  if (e instanceof UserError) return json({ error: e.message }, e.status);
  if (e instanceof z.ZodError)
    return json(
      {
        error: e.issues
          .slice(0, 3)
          .map((i) => i.path.join(".") + " " + i.message)
          .join(" · "),
      },
      422,
    );
  if (
    e instanceof Error &&
    /^(CSV|Wrong column|Use the canonical|Import up to|GitHub|Enter a public|Add a header|Invalid AWS|Model service|Live inference|Recorded response)/.test(
      e.message,
    )
  )
    return json({ error: e.message }, 422);
  console.error("workspace_failed", { code: storageCode(e) });
  const response = json(
    {
      error:
        "Workspace storage may be unavailable. Your last saved checkpoint is safe. Retry in a moment.",
    },
    503,
  );
  response.headers.set("Retry-After", "2");
  return response;
}
function credential(r: NextRequest) {
  return (
    r.cookies.get(sessionCookie(r.nextUrl.searchParams.get("kind")))?.value ??
    ""
  );
}
export async function GET(r: NextRequest) {
  const resume =
    r.nextUrl.searchParams.get("resume") === "1" &&
    !r.nextUrl.searchParams.has("id");
  if (resume && !credential(r)) return json(null);
  try {
    const id = r.nextUrl.searchParams.get("id");
    return json(
      await getView(credential(r), id ? z.uuid().parse(id) : undefined),
    );
  } catch (e) {
    if (resume && e instanceof UserError && e.status === 401) return json(null);
    return fail(e);
  }
}
async function input(r: NextRequest) {
  if (
    r.headers.get("origin") !== r.nextUrl.origin &&
    r.headers.get("origin") !==
      (process.env.VERCEL ? "https://" : "http://") + r.headers.get("host")
  )
    throw new UserError("Refresh this page before making changes.", 403);
  if (r.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new UserError("Send a JSON request.", 415);
  const reader = r.body?.getReader();
  if (!reader) throw new UserError("Empty request.");
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 100000) {
      await reader.cancel();
      throw new UserError("Import is too large. Limit input to 100 KB.", 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new UserError("Invalid JSON. Check the file and retry.");
  }
}
export async function POST(r: NextRequest) {
  try {
    const data = await input(r);
    if (data?.type === "open") {
      const { kind, requestId } = z
        .strictObject({
          type: z.literal("open"),
          requestId: z.uuidv4().optional(),
          kind: z.enum(["demo", "customer"]),
        })
        .parse(data);
      const { token, result } = await openSession(
        kind,
        process.env.VERCEL
          ? (r.headers.get("x-vercel-forwarded-for") ?? "public")
          : "local",
        requestId,
      );
      const res = json(result, 201);
      res.cookies.set(sessionCookie(kind), token, {
        httpOnly: true,
        secure: r.nextUrl.protocol === "https:" || !!process.env.VERCEL,
        sameSite: "strict",
        path: "/",
        maxAge: 86400,
      });
      return res;
    }
    if (data?.type === "delete") {
      const { workspace } = z
        .strictObject({ type: z.literal("delete"), workspace: z.uuid() })
        .parse(data);
      await removeSession(credential(r), workspace);
      const res = json({ deleted: true });
      res.cookies.delete(sessionCookie(r.nextUrl.searchParams.get("kind")));
      return res;
    }
    const token = credential(r);
    if (data?.type === "resumeInvestigation") {
      const { workspace } = z
        .strictObject({
          type: z.literal("resumeInvestigation"),
          workspace: z.uuid(),
        })
        .parse(data);
      const view = await getView(token, workspace);
      const pilot = view.state.pilot;
      if (pilot?.active)
        after(() => runForSession(token, view.id, pilot.started));
      return json(view);
    }
    const view = await mutate(token, envelope.parse(data));
    const pilot = view.state.pilot;
    if (pilot?.active)
      after(() => runForSession(token, view.id, pilot.started));
    return json(view);
  } catch (e) {
    return fail(e);
  }
}
