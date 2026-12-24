import React, { useState, useEffect, useRef } from "react";
import { names, sample, key, Project } from "./model";
import { useStore, db, set, patch, travel, load, state } from "./store";
import { download } from "./engine/export";
import { layout, typography } from "./engine/layout";
import { Field, Range, Check } from "./controls";
import { Board } from "./Board";
import { Inspector, Locks } from "./Inspector";
const labels = [
  "UP number",
  "DN number",
  "From · हिन्दी",
  "From · English",
  "To · हिन्दी",
  "To · English",
  "Name · हिन्दी",
  "Name · English",
  "Title · हिन्दी",
  "Title · English",
];
function Route({ j }: { j: number }) {
  const { p, mode } = useStore();
  const indices = [
    0,
    1,
    2,
    3,
    4,
    5,
    ...(mode === 0 ? [] : mode === 3 ? [8, 9] : [6, 7]),
  ];
  return (
    <details open>
      <summary>{j ? "Train " + j : "Route details"}</summary>
      <div className="form">
        {indices.map((i) => (
          <Field
            key={i}
            name={labels[i]}
            value={p.routes[j][i]}
            on={(v) => {
              const routes = structuredClone(p.routes);
              routes[j][i] = v;
              patch({ routes });
            }}
          />
        ))}
      </div>
    </details>
  );
}
function Library({ close }: { close: () => void }) {
  const { p, mode } = useStore(),
    [items, list] = useState<
      { name: string; p: Project; mode: number; design: boolean }[]
    >([]),
    [name, rename] = useState("");
  const file = useRef<HTMLInputElement>(null);
  async function refresh() {
    try {
      list(await db.table("library").toArray());
    } catch {
      alert("Storage unavailable. Use JSON instead.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  async function save(design: boolean) {
    if (!name.trim()) return alert("Enter a name first.");
    if (items.some((v) => v.name === name) && !confirm("Replace saved item?"))
      return;
    try {
      await db
        .table("library")
        .put({
          name,
          mode,
          design,
          p: design
            ? { ...p, routes: sample().routes, auto: true, head: ["", ""] }
            : p,
        });
      rename("");
      refresh();
    } catch {
      alert("Unable to save. Download a JSON backup.");
    }
  }
  return (
    <div className="shade">
      <div className="library">
        <div className="line">
          <h2>Projects & templates</h2>
          <span className="grow" />
          <button onClick={close}>×</button>
        </div>
        <p>
          Saved in this browser. Download JSON to keep a portable copy including
          photos.
        </p>
        <Field name="Name" value={name} on={rename} />
        <div className="line">
          <button className="active" onClick={() => save(false)}>
            Save project
          </button>
          <button onClick={() => save(true)}>Save design only</button>
        </div>
        <div className="line">
          <button
            onClick={() =>
              download(
                new Blob([JSON.stringify({ p, mode })], {
                  type: "application/json",
                }),
                "Rail-Studio.json",
              )
            }
          >
            Download JSON
          </button>
          <button onClick={() => file.current?.click()}>Open JSON</button>
        </div>
        <input
          hidden
          type="file"
          ref={file}
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const v = JSON.parse(await f.text());
              if (v.data?.routes?.length === 3) {
                const next = sample();
                next.routes[0] = v.data.routes[0];
                for (const j of [1, 2])
                  next.routes[j] = [
                    ...v.data.routes[j],
                    ...v.data.titles.slice((j - 1) * 2, j * 2),
                  ];
                next.head = v.data.head;
                next.auto = v.data.auto;
                load(next);
                alert(
                  "Imported the trial train details. Layout and photos use new defaults.",
                );
              } else load(v.p);
              set({ mode: [0, 1, 2, 3].includes(v.mode) ? v.mode : 1 });
              close();
            } catch {
              alert("Select a Rail Studio JSON file.");
            }
          }}
        />
        {items.map((v) => (
          <div key={v.name} className="line">
            <button
              className="grow"
              onClick={() => {
                load(
                  v.design
                    ? {
                        ...v.p,
                        routes: p.routes,
                        auto: p.auto,
                        head: p.head,
                        qty: p.qty,
                      }
                    : v.p,
                );
                set({ mode: v.mode });
                close();
              }}
            >
              {v.name} · {v.design ? "Design" : "Project"}
            </button>
            <button
              onClick={async () => {
                if (confirm("Delete " + v.name + "?")) {
                  await db.table("library").delete(v.name);
                  refresh();
                }
              }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function App() {
  const { p, mode: m, ready, status, sel, undo, redo } = useStore();
  const [panel, show] = useState("Train"),
    [only, toggle] = useState(false),
    [zoom, scale] = useState(100),
    [library, open] = useState(false),
    [view, filter] = useState(-1);
  const sides = m === 3 ? [0] : [0, 1];
  function close() {
    set({ sel: undefined });
    toggle(false);
  }
  function switchMode(i: number) {
    close();
    filter(-1);
    set({ mode: i });
    scale(100);
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        close();
        open(false);
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key)) {
        e.preventDefault();
        travel(e.shiftKey || e.key === "y");
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, []);
  useEffect(() => {
    if (!sel || sel.part.kind !== "background") toggle(false);
  }, [sel]);
  if (!ready) return <p>Opening Rail Studio…</p>;
  const issues: string[] = [];
  for (const side of sides)
    for (const part of layout(p, m, side)) {
      const a = p.styles[key(m, side, part.id)] || {};
      if (a.hidden || part.kind !== "text") continue;
      const t = typography(part, p, a);
      if (!part.value?.trim()) issues.push(part.label + " is blank");
      else if (t.length / t.natural < 0.55)
        issues.push(part.label + " is compressed below 55%");
    }
  function reset(blank: boolean) {
    if (
      !confirm(
        blank
          ? "Clear the current train details? Your styles will stay."
          : "Restore all samples and discard current changes?",
      )
    )
      return;
    close();
    if (blank) {
      const routes = structuredClone(p.routes);
      for (const j of m < 2 ? [0] : [1, 2]) routes[j].fill("");
      patch({ routes, auto: true, head: ["", ""] });
      show("Train");
    } else state().update(sample());
  }
  return (
    <>
      <header>
        <div className="logo">
          <span>⇄</span> Rail Studio
        </div>
        <small>{status}</small>
        <span className="grow" />
        <button onClick={() => reset(true)}>New train</button>
        <button
          onClick={() => {
            close();
            open(true);
          }}
        >
          Projects
        </button>
        <button
          className="gold"
          onClick={() => {
            close();
            setTimeout(() => window.print(), 180);
          }}
        >
          Print / PDF
        </button>
      </header>
      <nav>
        {names.map((n, i) => (
          <button
            key={n}
            className={m === i ? "current" : ""}
            onClick={() => switchMode(i)}
          >
            {n}
          </button>
        ))}
      </nav>
      <main>
        <section className="rail">
          <div className="tabs">
            {["Train", "Design", "Layers"].map((t) => (
              <button
                key={t}
                className={panel === t ? "active" : ""}
                onClick={() => show(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {panel === "Train" && (
            <>
              {(m < 2 ? [0] : [1, 2]).map((j) => (
                <Route key={j} j={j} />
              ))}
              {m === 1 && (
                <details open>
                  <summary>Route heading</summary>
                  <Check
                    label="Use station names"
                    value={p.auto}
                    on={(auto) => patch({ auto })}
                  />
                  {!p.auto &&
                    p.head.map((v, i) => (
                      <Field
                        key={i}
                        name={i ? "English" : "Hindi"}
                        value={v}
                        on={(val) => {
                          const head = [...p.head];
                          head[i] = val;
                          patch({ head });
                        }}
                      />
                    ))}
                </details>
              )}
              <button onClick={() => reset(false)}>Restore samples</button>
            </>
          )}
          {panel === "Design" && (
            <>
              <h3>All boards</h3>
              <label className="line">
                Default ink
                <input
                  type="color"
                  value={p.ink}
                  onChange={(e) => patch({ ink: e.target.value })}
                />
              </label>
              <Range
                name="Font size"
                min={60}
                max={125}
                value={p.size}
                on={(size) => patch({ size })}
              />
              <Range
                name="Text width"
                min={50}
                max={125}
                value={p.wide}
                on={(wide) => patch({ wide })}
              />
              <Range
                name="Border"
                min={0}
                max={8}
                step={0.5}
                value={p.border}
                on={(border) => patch({ border })}
              />
              <h3>Alignment & sync</h3>
              <Locks />
              <button
                onClick={() =>
                  patch({
                    styles: Object.fromEntries(
                      Object.entries(p.styles).filter(
                        ([k]) => !k.startsWith(m + ":"),
                      ),
                    ),
                  })
                }
              >
                Reset this layout
              </button>
            </>
          )}
          {panel === "Layers" &&
            sides.map((s) => (
              <details key={s} open>
                <summary>
                  {m === 3
                    ? "Link panel"
                    : m === 2
                      ? ["Hindi", "English"][s]
                      : s
                        ? "DN"
                        : "UP"}
                </summary>
                {layout(p, m, s).map((a) => {
                  const id = key(m, s, a.id),
                    b = p.styles[id] || {};
                  return (
                    <div key={id} className="line">
                      <button
                        className="grow"
                        onClick={() => {
                          filter(-1);
                          set({ sel: { part: a, side: s } });
                        }}
                      >
                        {a.label}
                      </button>
                      {a.kind !== "background" && (
                        <button
                          onClick={() =>
                            patch({
                              styles: {
                                ...p.styles,
                                [id]: { ...b, hidden: !b.hidden },
                              },
                            })
                          }
                        >
                          {b.hidden ? "Show" : "Hide"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </details>
            ))}
        </section>
        <section className="workspace">
          <div className="line">
            <div>
              <small className="kicker">LIVE PREVIEW</small>
              <h2>{names[m]}</h2>
            </div>
            <span className="grow" />
            <button disabled={!undo.length} onClick={() => travel()}>
              ↶ Undo
            </button>
            <button disabled={!redo.length} onClick={() => travel(true)}>
              ↷ Redo
            </button>
          </div>
          <div className="toolbar">
            <button onClick={() => scale(Math.max(100, zoom - 25))}>−</button>
            <button onClick={() => scale(100)}>{zoom}%</button>
            <button onClick={() => scale(Math.min(400, zoom + 25))}>+</button>
            <span className="grow" />
            {m !== 3 && (
              <select
                aria-label="Board view"
                value={view}
                onChange={(e) => {
                  close();
                  filter(+e.target.value);
                }}
              >
                <option value="-1">Show both</option>
                <option value="0">{m === 2 ? "Hindi" : "UP"}</option>
                <option value="1">{m === 2 ? "English" : "DN"}</option>
              </select>
            )}
          </div>
          {sides
            .filter((s) => view === -1 || view === s || m === 3)
            .map((s) => (
              <Board key={m + "-" + s} side={s} onlyBg={only} zoom={zoom} />
            ))}
          <p>
            Click a word, arrow or shape to edit it. Drag to move. Choose Photos
            to blend your own images.
          </p>
          {issues.length > 0 && (
            <div className="warning">{[...new Set(issues)].join(" · ")}</div>
          )}
        </section>
      </main>
      {sel && (
        <Inspector
          key={m + ":" + sel.side + ":" + sel.part.id}
          only={only}
          toggle={toggle}
        />
      )}
      {library && <Library close={() => open(false)} />}
    </>
  );
}
