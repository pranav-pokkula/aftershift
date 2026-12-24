"use client";

import { useState } from "react";
import "./landing.css";

const demo = "/workspace?start=compiler";
const customer = "/workspace?start=customer";
const stages = [
  {
    name: "Disruption",
    title: "Model retirement",
    description:
      "Aster Route v1 is retiring. Two routing capabilities depend on it.",
  },
  {
    name: "Candidate",
    title: "Replacement proposed",
    description:
      "Relay Standard is a candidate for the existing routing contract.",
  },
  {
    name: "Recovery",
    title: "Rehearsed path",
    description:
      "The illustration shows a replacement path after a successful rehearsal.",
  },
];

function Brand() {
  return (
    <a className="as-brand" href="/" aria-label="Aftershift home">
      <svg width="36" height="33" viewBox="0 0 36 33" aria-hidden="true">
        <g fill="currentColor">
          <path d="m1 28 10-23h6L7 28z" />
          <path d="m11 28 10-23h6L17 28z" />
          <path d="m21 28 7-16 7 16z" />
        </g>
      </svg>
      AFTERSHIFT
    </a>
  );
}

function Plate({
  x,
  y,
  tone,
  type,
}: {
  x: number;
  y: number;
  tone: string;
  type: "app" | "provider";
}) {
  const width = type === "app" ? 43 : 66;
  const depth = width / 2;
  const polygon = `0,${-depth} ${width},0 0,${depth} ${-width},0`;
  return (
    <g transform={`translate(${x} ${y})`} className={`as-plate ${tone}`}>
      {[14, 7, 0].map((offset) => (
        <g key={offset} transform={`translate(0 ${offset})`}>
          <polygon points={polygon} />
          <path
            d={`M${-width},0 v4 L0,${depth + 4} l${width},${-depth}v-4 L0,${depth}Z`}
            className="as-edge"
          />
        </g>
      ))}
      {type === "app" ? (
        <g className="as-glyph">
          <path d="m-15 0 15-7 15 7-15 7z m0 0v-7 M-8-3.5l15 7" />
        </g>
      ) : (
        <g className="as-glyph">
          <path d="m-21 0 20-10 21 10-21 10z m8 0 12-6 13 6-13 6z m8 0 4-2 5 2-5 2z" />
        </g>
      )}
    </g>
  );
}

function Atlas() {
  const [stage, setStage] = useState(0);
  return (
    <figure id="atlas" className={`as-atlas as-stage-${stage}`}>
      <div className="as-maphead">
        <span>Dependency atlas</span>
        <span className="as-concept">Concept preview</span>
      </div>
      <svg
        className="as-map-canvas"
        viewBox="0 0 620 338"
        role="img"
        aria-label={`Illustrative dependency atlas. ${stages[stage].description}`}
      >
        <defs>
          <pattern
            id="as-mesh"
            width="51.96"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="m0 0 51.96 30M51.96 0 0 30"
              stroke="#567060"
              strokeOpacity=".24"
              strokeWidth=".7"
              fill="none"
            />
          </pattern>
        </defs>
        <rect width="620" height="338" fill="url(#as-mesh)" />
        <g className="as-traces">
          <path
            className="as-feed"
            d="m117 97 126 74 45-26 42 24 M122 246l94-54 28-21"
          />
          <path className="as-new-route" d="m330 169 39 23 55-32 33 19 65-38" />
        </g>
        <g className="as-feed-pins" fill="#dc8175">
          <circle cx="243" cy="171" r="4" />
          <circle cx="288" cy="145" r="3" />
        </g>
        <Plate x={117} y={88} type="app" tone="as-healthy" />
        <Plate x={122} y={239} type="app" tone="as-healthy" />
        <Plate x={330} y={150} type="provider" tone="as-origin" />
        <Plate x={522} y={125} type="provider" tone="as-replacement" />
        <g className="as-label">
          <text x="117" y="147" textAnchor="middle">
            Folio Desk
          </text>
          <text x="122" y="299" textAnchor="middle">
            Postbox
          </text>
          <text x="330" y="224" textAnchor="middle">
            Aster Route
          </text>
          <text x="522" y="198" textAnchor="middle">
            Relay Standard
          </text>
        </g>
        <g className="as-small-label">
          <text x="330" y="241" textAnchor="middle">
            RETIRING · V1
          </text>
          <text x="522" y="215" textAnchor="middle">
            {stage === 2 ? "REHEARSED · V2" : "CANDIDATE · V2"}
          </text>
        </g>
      </svg>
      <div className="as-mapfoot">
        {stages.map((s, i) => (
          <button
            key={s.name}
            type="button"
            onClick={() => setStage(i)}
            aria-pressed={i === stage}
          >
            {s.name}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">
        <strong>{stages[stage].title}.</strong> {stages[stage].description}
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div className="as-landing">
      <div className="as-shell">
        <header className="as-header">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#atlas">Dependency atlas</a>
            <a href="#workflow">Workflow</a>
            <a className="as-worklink" href={customer}>
              Open workspace
            </a>
          </nav>
        </header>
        <main>
          <section className="as-hero" aria-labelledby="as-headline">
            <div className="as-hero-copy">
              <p className="as-kicker">Software dependency continuity</p>
              <h1 id="as-headline">
                Change is inevitable.
                <br />
                <em>Failure doesn't have to be.</em>
              </h1>
              <p className="as-intro">
                Trace a provider change through your applications. Test a
                replacement against the behaviors you rely on before approving a
                migration.
              </p>
              <div className="as-actions">
                <a className="as-primary" href={demo}>
                  Explore live demo
                </a>
                <a className="as-secondary" href={customer}>
                  Create a workspace
                </a>
              </div>
            </div>
            <Atlas />
          </section>
          <section
            className="as-workflow"
            id="workflow"
            aria-label="How Aftershift works"
          >
            <article>
              <span className="as-kicker">Discovery</span>
              <h2>Know what you depend on.</h2>
              <p>
                Import a repository or manifest. Inspect the evidence behind
                each connection.
              </p>
            </article>
            <article>
              <span className="as-kicker">Impact analysis</span>
              <h2>Understand what changes.</h2>
              <p>
                Trace a vendor notice to the capabilities and applications that
                share a dependency.
              </p>
            </article>
            <article>
              <span className="as-kicker">Migration rehearsal</span>
              <h2>Prove what survives.</h2>
              <p>
                Compare alternatives, inspect failed assertions and approve a
                recovery inside the rehearsal environment.
              </p>
            </article>
          </section>
        </main>
        <footer className="as-footer">
          <Brand />
          <span>Dependency continuity</span>
          <a href={demo}>Enter demo</a>
        </footer>
      </div>
    </div>
  );
}
