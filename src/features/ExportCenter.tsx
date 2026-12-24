import React, { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Download,
  X,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { catalog, choice, Pick } from "./catalog";
import { patch, useStore } from "../store";
import { Check } from "../controls";
import { modes, names } from "../model";
import { generate, Format } from "./output";
import { Board } from "../Board";
import { CoachArt } from "./Coach";
export function ExportCenter({ close }: { close: () => void }) {
  const { p } = useStore(),
    [format, choose] = useState<Format>(
      (localStorage.getItem("railFormat") as Format) || "Combined PDF",
    ),
    [actual, physical] = useState(false),
    [repeat, copies] = useState(false),
    [labels, label] = useState(true),
    [busy, working] = useState<AbortController>(),
    [pct, progress] = useState(0),
    [preview, see] = useState(false);
  const all = catalog(p),
    selected = all.filter((i) => choice(p, i.id, i.base).on),
    groups = [...new Set(all.map((i) => i.m))],
    sum = selected.reduce((n, i) => n + choice(p, i.id, i.base).qty, 0);
  const presets = ["All", "Destination", "Panel", "Coach", "Clear"];
  function preset(n: number) {
    const selection = { ...p.selection };
    for (const i of all)
      selection[i.id] = {
        ...choice(p, i.id, i.base),
        on: n === 0 || modes(p.link)[[0, 0, 1, 4, -1][n]] === i.m,
      };
    patch({ selection });
  }
  function shift(i: number, d: number) {
    const order = [...groups];
    order.splice(i + d, 0, ...order.splice(i, 1));
    patch({ order });
  }
  async function start() {
    const controller = new AbortController();
    working(controller);
    progress(0);
    try {
      localStorage.setItem("railFormat", format);
      await generate(
        p,
        selected,
        format,
        actual,
        repeat,
        labels,
        progress,
        controller.signal,
      );
    } catch (e) {
      if (!controller.signal.aborted) alert(String(e));
    } finally {
      working(undefined);
    }
  }
  return (
    <div className="shade">
      <div className="exportBox">
        <div className="line">
          <h2>Export centre</h2>
          <span className="grow" />
          <button disabled={!!busy} onClick={() => see(!preview)}>
            {preview ? <SlidersHorizontal /> : <Eye />}
            {preview ? "Selection" : "Preview"}
          </button>
          <button disabled={!!busy} aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="exportBody">
          {preview ? (
            <div className="proof">
              {selected.map((i) =>
                i.m === 7 ? (
                  <article key={i.id}>
                    <b>{i.label}</b>
                    <svg
                      style={{ display: "block", maxWidth: 230 }}
                      viewBox={"0 0 " + i.w + " " + i.h}
                    >
                      <CoachArt item={i} p={p} />
                    </svg>
                  </article>
                ) : (
                  <Board
                    key={i.id}
                    view={i.m}
                    side={i.s}
                    zoom={100}
                    onlyBg={false}
                  />
                ),
              )}
            </div>
          ) : (
            <fieldset disabled={!!busy}>
              <div className="line">
                {presets.map((t, i) => (
                  <button key={t} onClick={() => preset(i)}>
                    {t}
                  </button>
                ))}
              </div>
              {groups.map((m, n) => (
                <div className="exportGroup" key={m}>
                  <div className="line">
                    <b>{names[m]}</b>
                    <span className="grow" />
                    <button disabled={!n} onClick={() => shift(n, -1)}>
                      <ArrowUp />
                    </button>
                    <button
                      disabled={n === groups.length - 1}
                      onClick={() => shift(n, 1)}
                    >
                      <ArrowDown />
                    </button>
                  </div>
                  {all
                    .filter((i) => i.m === m)
                    .map((i) => (
                      <div className="line" key={i.id}>
                        <span className="grow">{i.label}</span>
                        <Pick id={i.id} base={i.base} />
                      </div>
                    ))}
                </div>
              ))}
            </fieldset>
          )}
          <fieldset disabled={!!busy}>
            <h3>Output</h3>
            <select
              value={format}
              onChange={(e) => choose(e.target.value as Format)}
            >
              {["Combined PDF", "Separate PDFs", "PNG", "SVG"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {format.includes("PDF") && (
              <div className="tabs">
                <button
                  className={!actual ? "active" : ""}
                  onClick={() => physical(false)}
                >
                  A4 proof
                </button>
                <button
                  className={actual ? "active" : ""}
                  onClick={() => physical(true)}
                >
                  Actual size
                </button>
              </div>
            )}
            <Check label="Show quantity" value={labels} on={label} />
            <Check label="Repeat copies" value={repeat} on={copies} />
            <p>
              {format === "Combined PDF"
                ? "One page per artwork or copy."
                : "Multiple files download as ZIP."}{" "}
              Quantity appears on A4 proofs and individual filenames. Actual
              artwork stays clean.
            </p>
            <p>
              Check all numbers and typography before printing. Physical sizes
              use millimetres.
            </p>
          </fieldset>
        </div>
        <div className="line">
          <b>
            {selected.length} designs · {sum} pieces
          </b>
          <span className="grow" />
          {busy ? (
            <button onClick={() => busy.abort()}>
              Cancel · {Math.round(pct * 100)}%
            </button>
          ) : (
            <button
              disabled={!selected.length}
              className="primary"
              onClick={start}
            >
              <Download />
              Export selected
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
