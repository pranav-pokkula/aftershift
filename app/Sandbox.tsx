"use client";
import { useEffect, useRef, useState } from "react";
import type { View } from "../lib/store";
async function request(data?: object, retry = true): Promise<View | null> {
  const res = await fetch(
    "/api/workspace?kind=demo" + (data ? "" : "&resume=1"),
    {
      cache: "no-store",
      signal: AbortSignal.timeout(28000),
      ...(data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    },
  );
  if (
    res.status === 503 &&
    retry &&
    (!data || ("type" in data && data.type === "open"))
  ) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 1300));
    return request(data, false);
  }
  const body = await res.json();
  if (!res.ok) throw Error(body?.error || "Unable to load the sandbox.");
  return body;
}
export function Brand() {
  return (
    <a className="brand" href="/">
      <svg width="35" height="32" viewBox="0 0 36 33" aria-hidden="true">
        <path
          fill="currentColor"
          d="M1 28l10-23h6L7 28z M11 28l10-23h6L17 28z M21 28l7-16 7 16z"
        />
      </svg>
      AFTERSHIFT
    </a>
  );
}

export function useSandbox() {
  const [v, set] = useState<View | null>(null),
    [busy, wait] = useState(""),
    [error, fail] = useState("");
  const lock = useRef(false),
    key = useRef("");
  useEffect(() => {
    let stale = false;
    void request()
      .then((data) => {
        if (!stale && !lock.current) set((old) => old ?? data);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, []);
  async function send(command: {
    type: string;
    budget?: number;
    fresh?: boolean;
    seal?: string;
    limited?: boolean;
    live?: boolean;
  }) {
    if (lock.current) return;
    lock.current = true;
    wait(
      ["repair", "discoverPolicy"].includes(command.type)
        ? command.live
          ? !command.fresh &&
            (command.type === "repair"
              ? v?.state.savedPayment
              : v?.state.savedPolicy)
            ? "Rechecking saved proposal…"
            : "Asking Gemini…"
          : "Checking examples…"
        : ["installRepair", "activatePolicy"].includes(command.type)
          ? "Running postchecks…"
          : "Restoring…",
    );
    fail("");
    try {
      let current = v ?? (await request());
      if (!current) {
        key.current ||= crypto.randomUUID();
        current = await request({
          type: "open",
          kind: "demo",
          requestId: key.current,
        });
        key.current = "";
      }
      if (!current) throw Error("Opening failed. Please retry.");
      set(current);
      const data = await request({
        workspace: current.id,
        version: current.version,
        operation: crypto.randomUUID(),
        command,
      });
      set(data);
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      fail(
        /fetch|abort|timeout|JSON|network|load failed/i.test(message)
          ? "Connection interrupted. Check the saved state below or refresh before retrying."
          : message,
      );
      try {
        set(await request());
      } catch {}
    } finally {
      wait("");
      lock.current = false;
    }
  }
  return { v, busy, error, send };
}

export function useInferencePreference(key: string) {
  const [enabled, set] = useState(true);
  useEffect(() => {
    try {
      set(sessionStorage.getItem(key) !== "off");
    } catch {}
  }, [key]);
  function change(next: boolean) {
    set(next);
    try {
      sessionStorage.setItem(key, next ? "on" : "off");
    } catch {}
  }
  return [enabled, change] as const;
}
