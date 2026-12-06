"use client";
import { useState } from "react";
import { trace, type Graph } from "../../lib/manifest";
export function Atlas({
  graph,
  target,
}: {
  graph: Graph;
  target?: string | null;
}) {
  const [selected, select] = useState("");
  const [zoom, setZoom] = useState(1);
  const pathNodes = new Set(activePath());
  function activePath() {
    return selected
      ? [
          selected,
          ...trace(graph, selected, "upstream", true).map((p) => p.node),
        ]
      : [];
  }
  const active = graph.nodes.find((n) => n.id === selected);
  const impacted = new Set(
    target ? trace(graph, target).map((p) => p.node) : [],
  );
  const columns = (["application", "capability", "provider"] as const).map(
    (kind) => graph.nodes.filter((n) => n.kind === kind),
  );
  const rows = Math.max(1, ...columns.map((nodes) => nodes.length)),
    height = Math.max(245, rows * 84 + 24);
  const pos = new Map(
    columns.flatMap((nodes, i) =>
      nodes.map(
        (n, j) =>
          [
            n.id,
            { x: 14 + i * 33, y: ((j + 1) / (nodes.length + 1)) * 100 },
          ] as const,
      ),
    ),
  );
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.name ?? id;
  return (
    <section className="panel atlas">
      <header>
        <div>
          <small>Topology</small>
          <h2>Dependency atlas</h2>
        </div>
        <span className="meta">{graph.edges.length} connections</span>
      </header>
      {graph.nodes.length === 0 ? (
        <p className="empty">
          Import an application manifest or a public repository to draw its
          dependencies.
        </p>
      ) : (
        <>
          <div className="atlas-tools">
            <button onClick={() => setZoom(1)} disabled={zoom === 1}>
              Fit
            </button>
            <button
              aria-label="Zoom in on atlas"
              disabled={zoom >= 2}
              onClick={() => setZoom((z) => z + 0.5)}
            >
              Zoom in
            </button>
          </div>
          <div
            className="atlas-scroll"
            tabIndex={0}
            aria-label="Scrollable dependency diagram"
          >
            <div className="atlas-canvas" style={{ width: zoom * 100 + "%" }}>
              <div className="atlas-cols">
                <span>Applications</span>
                <span>Capabilities</span>
                <span>Providers</span>
              </div>
              <div className="map" style={{ height }}>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {graph.edges.map((e) => {
                    const a = pos.get(e.from)!,
                      b = pos.get(e.to)!;
                    const mid = (a.x + b.x) / 2;
                    return (
                      <path
                        key={e.from + e.to}
                        d={`M ${a.x} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`}
                        className={
                          pathNodes.has(e.from) && pathNodes.has(e.to)
                            ? "selected-path"
                            : e.to === target || impacted.has(e.to)
                              ? "disrupted"
                              : ""
                        }
                      />
                    );
                  })}
                </svg>
                {graph.nodes.map((n) => {
                  const p = pos.get(n.id)!;
                  return (
                    <button
                      key={n.id}
                      aria-pressed={selected === n.id}
                      onClick={() => select(n.id)}
                      className={
                        "map-node " +
                        n.kind +
                        " " +
                        (n.id === target
                          ? "disrupted"
                          : impacted.has(n.id)
                            ? "affected"
                            : "")
                      }
                      style={{ left: p.x + "%", top: p.y + "%" }}
                    >
                      <i>
                        {n.kind === "application"
                          ? "▦"
                          : n.kind === "provider"
                            ? "◇"
                            : "⌁"}
                      </i>
                      <span>{n.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {active && (
            <div className="inspector">
              <strong>{active.name}</strong> · {active.kind} {active.version}{" "}
              {active.contract}{" "}
              <p>
                {graph.edges
                  .filter((e) => e.from === active.id || e.to === active.id)
                  .map(
                    (e) => name(e.from) + " → " + name(e.to) + " · " + e.source,
                  )
                  .join(" / ") || "Isolated node."}
              </p>
            </div>
          )}
          <details className="atlas-list">
            <summary>Inspect dependency paths</summary>
            {graph.edges.map((e) => (
              <p key={e.from + e.to}>
                {name(e.from)} → {name(e.to)}{" "}
                <small>
                  {e.status} · {e.source}
                </small>
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
