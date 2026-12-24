import { notice } from "./Dialogs";
import React, { useState } from "react";
import { useStore, patch, photoFrom, db } from "./store";
import { bgIndex, Background, Photo, blankBg } from "./model";
import { Check, Range } from "./controls";
export function Photos({
  side,
  only,
  toggle,
}: {
  side: number;
  only: boolean;
  toggle: (v: boolean) => void;
}) {
  const { p, mode } = useStore(),
    index = bgIndex(p, mode, side),
    bg = p.bg[index];
  const [selected, select] = useState(0),
    [library, show] = useState<Photo[]>([]);
  const list = bg.images,
    i = Math.min(selected, list.length - 1),
    image = list[i];
  function update(delta: Partial<Background>) {
    const all = [...p.bg];
    all[index] = { ...bg, ...delta };
    patch({ bg: all });
  }
  function edit(delta: Partial<Photo>) {
    update({
      images: list.map((im, n) => (n === i ? { ...im, ...delta } : im)),
    });
  }
  async function files(
    e: React.ChangeEvent<HTMLInputElement>,
    replace = false,
  ) {
    const picked = [...(e.target.files || [])];
    e.target.value = "";
    if (!picked.length) return;
    try {
      const newPhotos = await Promise.all(picked.map(photoFrom));
      if (replace) edit(newPhotos[0]);
      else {
        select(list.length);
        update({ images: [...list, ...newPhotos], visible: true });
      }
    } catch {
      notice("Please use a valid JPG, PNG or WebP photo.");
    }
  }
  function shift(d: number) {
    const a = [...list];
    a.splice(i + d, 0, ...a.splice(i, 1));
    select(i + d);
    update({ images: a });
  }
  async function saved() {
    try {
      show(await db.table("photos").toArray());
    } catch {
      notice("Browser storage unavailable");
    }
  }
  return (
    <>
      <label className="upload">
        ＋ Add photos
        <input
          hidden
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => files(e)}
        />
      </label>
      <small>Choose one or several photos. Stored on this device.</small>
      <Range
        name="Visibility"
        unit="%"
        value={bg.opacity}
        on={(opacity) => update({ opacity })}
      />
      <Range
        name="Blend"
        unit="%"
        max={95}
        value={bg.blend}
        on={(blend) => update({ blend })}
      />
      <div className="line">
        {[8, 18, 25, 40].map((n) => (
          <button key={n} onClick={() => update({ opacity: n })}>
            {n}%
          </button>
        ))}
      </div>
      <div className="line">
        <Check
          label="Show photos"
          value={bg.visible}
          on={(visible) => update({ visible })}
        />
        <Check label="Photo only" value={only} on={toggle} />
      </div>
      {(mode < 2 || mode === 4) && (
        <Check
          label="Same background on UP and DN"
          value={p.bgSync}
          on={(v) => {
            const all = [...p.bg];
            if (!v) all[mode * 2 + 1] = bg;
            else all[mode * 2] = bg;
            patch({ bgSync: v, bg: all });
          }}
        />
      )}
      <div className="thumbs">
        {list.map((a, n) => (
          <button
            key={n}
            className={n === i ? "active" : ""}
            onClick={() => select(n)}
          >
            <img alt={a.name} src={a.src} />
            {n + 1}
          </button>
        ))}
      </div>
      {image && (
        <>
          <div className="line">
            <button disabled={!i} onClick={() => shift(-1)}>
              ←
            </button>
            <button disabled={i === list.length - 1} onClick={() => shift(1)}>
              →
            </button>
            <label className="fileBtn">
              Replace
              <input
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => files(e, true)}
              />
            </label>
            <button
              onClick={() => update({ images: list.filter((_, n) => n !== i) })}
            >
              Remove
            </button>
          </div>
          <Range
            name="Share"
            min={0.25}
            max={4}
            step={0.05}
            value={image.weight}
            on={(weight) => edit({ weight })}
          />
          <Range
            name="Zoom"
            min={1}
            max={5}
            step={0.05}
            value={image.zoom}
            on={(zoom) => edit({ zoom })}
          />
          <Range name="Crop X" value={image.x} on={(x) => edit({ x })} />
          <Range name="Crop Y" value={image.y} on={(y) => edit({ y })} />
          <Range
            name="Opacity"
            value={image.opacity}
            on={(opacity) => edit({ opacity })}
          />
          {(["brightness", "contrast", "saturation"] as const).map((k) => (
            <Range
              key={k}
              name={k}
              max={200}
              value={image[k]}
              on={(n) => edit({ [k]: n })}
            />
          ))}
          <button
            onClick={async () => {
              await db.table("photos").put(image);
              saved();
            }}
          >
            Save photo to library
          </button>
        </>
      )}
      <details>
        <summary>All photos · adjustments</summary>
        {(["brightness", "contrast", "saturation"] as const).map((k) => (
          <Range
            key={k}
            name={k}
            max={200}
            value={bg[k]}
            on={(n) => update({ [k]: n })}
          />
        ))}
        <button onClick={() => update({ ...blankBg(), images: list })}>
          Reset adjustments
        </button>{" "}
        <button onClick={() => update(blankBg())}>Remove all</button>
      </details>
      <button onClick={saved}>Open local photo library</button>
      {library.map((im) => (
        <div key={im.name} className="line">
          <button onClick={() => update({ images: [...list, im] })}>
            ＋ {im.name}
          </button>
          <button
            onClick={async () => {
              await db.table("photos").delete(im.name);
              saved();
            }}
          >
            ×
          </button>
        </div>
      ))}
    </>
  );
}
