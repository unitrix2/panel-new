import React, { useState, useRef, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { Check, ChevronDown, Info, TriangleAlert, X } from "lucide-react";
import "./dialogs.css";

type Choice = { value: string; text: string };
type Request = {
  title: string;
  body?: string;
  confirm?: string;
  choices?: Choice[];
  value?: string;
};
function launch(opts: Request) {
  return new Promise<string | null>((resolve) => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    root.render(
      <Dialog
        {...opts}
        finish={(value) => {
          root.unmount();
          host.remove();
          resolve(value);
        }}
      />,
    );
  });
}
export function notice(body: string) {
  void launch({ title: "Rail Studio", body });
}
export async function ask(title: string, body: string, confirm: string) {
  return (await launch({ title, body, confirm })) === "yes";
}
function Dialog({
  title,
  body,
  confirm,
  choices,
  value,
  finish,
}: Request & { finish: (s: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [hex, set] = useState(value || "#191662");
  const valid = /^#[0-9a-f]{6}$/i.test(hex);
  const colour = value !== undefined && !choices;
  const palette = [
    "#191662",
    "#172554",
    "#075985",
    "#0f766e",
    "#15803d",
    "#7138bb",
    "#be123c",
    "#ef4444",
    "#eb712e",
    "#eab308",
    "#000000",
    "#ffffff",
  ];
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    (
      el.querySelector("[aria-selected=true],.cancel,.ok") as HTMLElement
    )?.focus();
  }, []);
  function end(v: string | null) {
    ref.current?.close();
    finish(v);
  }
  function channel(index: number) {
    return parseInt(
      (valid ? hex : "#000000").slice(index * 2 + 1, index * 2 + 3),
      16,
    );
  }
  return (
    <dialog
      ref={ref}
      className="appDialog"
      aria-labelledby="dialogTitle"
      onCancel={(e) => {
        e.preventDefault();
        end(null);
      }}
      onClick={(e) => {
        if (e.target === ref.current) end(null);
      }}
      onKeyDown={(e) => {
        if (
          choices &&
          ["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)
        ) {
          e.preventDefault();
          const list = Array.from(
              ref.current!.querySelectorAll<HTMLButtonElement>("[role=option]"),
            ),
            n = list.indexOf(document.activeElement as HTMLButtonElement);
          list[
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? list.length - 1
                : (n + (e.key === "ArrowUp" ? -1 : 1) + list.length) %
                  list.length
          ]?.focus();
        }
      }}
    >
      <div className="dialogContent">
        <div className="line">
          {confirm ? <TriangleAlert /> : <Info />}
          <h3 id="dialogTitle">{title}</h3>
          <span className="grow" />
          <button aria-label="Close dialog" onClick={() => end(null)}>
            <X />
          </button>
        </div>
        {body && <p>{body}</p>}
        {choices ? (
          <div className="choices" role="listbox" aria-label={title}>
            {choices.map((o) => (
              <button
                key={o.value}
                role="option"
                aria-selected={value === o.value}
                onClick={() => end(o.value)}
              >
                {o.text}
                {value === o.value && <Check />}
              </button>
            ))}
          </div>
        ) : (
          <>
            {colour && (
              <>
                <div className="palette">
                  {palette.map((c) => (
                    <button
                      aria-label={c}
                      key={c}
                      style={{ background: c }}
                      onClick={() => set(c)}
                    />
                  ))}
                </div>
                <label className="line">
                  <span
                    className="colourSample"
                    style={{ background: valid ? hex : "transparent" }}
                  />
                  Hex
                  <input
                    aria-label="Hex"
                    type="text"
                    maxLength={7}
                    value={hex}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                {["Red", "Green", "Blue"].map((name, i) => (
                  <label className="channel" key={name}>
                    {name}
                    <input
                      type="range"
                      min="0"
                      max="255"
                      value={channel(i)}
                      onChange={(e) =>
                        set(
                          "#" +
                            [0, 1, 2]
                              .map((j) =>
                                (i === j ? +e.target.value : channel(j))
                                  .toString(16)
                                  .padStart(2, "0"),
                              )
                              .join(""),
                        )
                      }
                    />
                    {channel(i)}
                  </label>
                ))}
              </>
            )}
            <div className="line">
              <span className="grow" />
              {(confirm || colour) && (
                <button className="cancel" onClick={() => end(null)}>
                  Cancel
                </button>
              )}
              <button
                className="primary ok"
                disabled={colour && !valid}
                onClick={() => end(colour ? hex : "yes")}
              >
                {confirm || (colour ? "Apply" : "OK")}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
type Props = {
  value: string | number;
  onChange: (e: { target: { value: string } }) => void;
  children?: React.ReactNode;
  "aria-label"?: string;
};
export function Select(props: Props) {
  const choices: Choice[] = [];
  React.Children.forEach(props.children, (o) => {
    if (
      React.isValidElement<{
        children: React.ReactNode;
        value?: string | number;
      }>(o)
    ) {
      const text = React.Children.toArray(o.props.children).join("");
      choices.push({ text, value: String(o.props.value ?? text) });
    }
  });
  const value = String(props.value);
  return (
    <button
      type="button"
      className="uiSelect"
      aria-label={props["aria-label"]}
      aria-haspopup="dialog"
      onClick={async () => {
        const v = await launch({
          title: props["aria-label"] || "Choose an option",
          choices,
          value,
        });
        if (v !== null) props.onChange({ target: { value: v } });
      }}
    >
      <span>{choices.find((c) => c.value === value)?.text || value}</span>
      <ChevronDown />
    </button>
  );
}
export function Colour({ value, onChange }: Props) {
  return (
    <button
      type="button"
      className="uiColour"
      aria-label="Choose colour"
      aria-haspopup="dialog"
      onClick={async () => {
        const v = await launch({
          title: "Choose colour",
          value: String(value),
        });
        if (v) onChange({ target: { value: v } });
      }}
    >
      <span style={{ background: String(value) }} />
      {value}
    </button>
  );
}

export function Tooltips() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tip = ref.current!;
    let timer = 0;
    function hide() {
      clearTimeout(timer);
      tip.hidden = true;
    }
    function show(e: PointerEvent) {
      hide();
      if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
      const button = e.target.closest<HTMLElement>("[data-tip]");
      if (!button) return;
      timer = window.setTimeout(() => {
        if (!button.isConnected || !button.matches(":hover")) return;
        const box = button.getBoundingClientRect();
        tip.textContent = button.dataset.tip || "";
        tip.hidden = false;
        tip.style.left =
          Math.max(
            6,
            Math.min(
              innerWidth - tip.offsetWidth - 6,
              box.left + (box.width - tip.offsetWidth) / 2,
            ),
          ) + "px";
        tip.style.top =
          (box.bottom + tip.offsetHeight + 40 < innerHeight
            ? box.bottom + 7
            : box.top - tip.offsetHeight - 7) + "px";
      }, 420);
    }
    document.addEventListener("pointerover", show);
    const events = ["pointerout", "scroll", "pointerdown", "keydown"];
    events.forEach((t) => document.addEventListener(t, hide, true));
    return () => {
      hide();
      document.removeEventListener("pointerover", show);
      events.forEach((t) => document.removeEventListener(t, hide, true));
    };
  }, []);
  return <div ref={ref} hidden className="appTip" role="tooltip" />;
}
