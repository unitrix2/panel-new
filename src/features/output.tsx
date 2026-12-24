import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { zipSync } from "fflate";
import { bgIndex, Project } from "../model";
import { Artwork } from "../Board";
import { CoachArt } from "./Coach";
import { Item, choice } from "./catalog";
import { blend } from "../engine/blend";
import { download } from "../engine/export";
export type Format = "Combined PDF" | "Separate PDFs" | "PNG" | "SVG";
export async function generate(
  p: Project,
  items: Item[],
  format: Format,
  actual: boolean,
  repeat: boolean,
  labels: boolean,
  progress: (n: number) => void,
  signal: AbortSignal,
) {
  await document.fonts.ready;
  const pdfMode = format.includes("PDF"),
    files: Record<string, Uint8Array> = {};
  const PDF = pdfMode ? (await import("jspdf")).jsPDF : null;
  let pdf: import("jspdf").jsPDF | undefined;
  const host = document.createElement("div"),
    root = createRoot(host);
  const total = items.reduce(
    (a, i) => a + (repeat ? choice(p, i.id, i.base).qty : 1),
    0,
  );
  if (total > 500)
    throw Error(
      "For a large batch select up to 500 copies per export or turn off Repeat.",
    );
  let done = 0;
  const folder =
    (p.routes[p.link ? 1 : 0][0].replace(/[^0-9A-Za-z]/g, "") || "Train") +
    "-RailStudio";
  try {
    for (const [index, i] of items.entries()) {
      signal.throwIfAborted();
      const opt = choice(p, i.id, i.base),
        bg = p.bg[bgIndex(p, i.m, i.s)];
      const photo =
        i.m !== 7 && bg?.visible && bg.images.length
          ? await blend(bg, i.h)
          : "";
      const base =
        String(index + 1).padStart(3, "0") +
        "-" +
        i.label.replace(/[^\p{L}\p{M}\d-]+/gu, "-") +
        (labels ? "-Qty" + opt.qty : "");
      flushSync(() =>
        root.render(
          <svg
            viewBox={"0 0 " + i.w + " " + i.h}
            width={i.w + "mm"}
            height={i.h + "mm"}
          >
            {i.m === 7 ? (
              <CoachArt item={i} p={p} />
            ) : (
              <Artwork p={p} m={i.m} side={i.s} photo={photo} />
            )}
          </svg>,
        ),
      );
      const svg = host.querySelector("svg")!,
        serialize = () =>
          new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml;charset=utf-8",
          });
      let bytes: Uint8Array;
      if (format === "SVG")
        bytes = new Uint8Array(await serialize().arrayBuffer());
      else {
        const canvas = document.createElement("canvas");
        canvas.width = i.w * 3;
        canvas.height = i.h * 3;
        svg.setAttribute("width", String(canvas.width));
        svg.setAttribute("height", String(canvas.height));
        const url = URL.createObjectURL(serialize()),
          img = new Image();
        try {
          img.src = url;
          await img.decode();
          canvas.getContext("2d")!.drawImage(img, 0, 0);
        } finally {
          URL.revokeObjectURL(url);
        }
        const blob = await new Promise<Blob>((ok, no) =>
          canvas.toBlob(
            (b) => (b ? ok(b) : no(Error("Canvas failed"))),
            "image/png",
          ),
        );
        canvas.width = 0;
        bytes = new Uint8Array(await blob.arrayBuffer());
      }
      for (let copy = 0; copy < (repeat ? opt.qty : 1); copy++) {
        signal.throwIfAborted();
        if (PDF) {
          const landscape = actual && i.w > i.h,
            orientation = landscape ? "landscape" : "portrait",
            size: "a4" | [number, number] = actual ? [i.w, i.h] : "a4";
          if (!pdf)
            pdf = new PDF({
              unit: "mm",
              format: size,
              orientation,
              compress: true,
            });
          else pdf.addPage(size, orientation);
          const scale = actual ? 1 : Math.min(190 / i.w, 253 / i.h);
          if (!actual) {
            pdf.setFontSize(13);
            pdf.text(i.label.replace(/[^ -~]/g, " "), 10, 15);
            if (labels)
              pdf.text("Qty: " + opt.qty, 198, 15, { align: "right" });
          }
          pdf.addImage(
            bytes,
            "PNG",
            actual ? 0 : (210 - i.w * scale) / 2,
            actual ? 0 : 24,
            i.w * scale,
            i.h * scale,
            base,
            "FAST",
          );
        } else
          files[
            base + (repeat ? "-" + (copy + 1) : "") + "." + format.toLowerCase()
          ] = bytes;
        progress(++done / total);
        await new Promise((r) => setTimeout(r, 5));
      }
      if (pdf && format === "Separate PDFs") {
        files[base + ".pdf"] = new Uint8Array(pdf.output("arraybuffer"));
        pdf = undefined;
      }
    }
    signal.throwIfAborted();
    if (pdf) download(pdf.output("blob"), folder + ".pdf");
    else {
      const keys = Object.keys(files);
      if (keys.length === 1)
        download(new Blob([new Uint8Array(files[keys[0]])]), keys[0]);
      else
        download(
          new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
            type: "application/zip",
          }),
          folder + ".zip",
        );
    }
  } finally {
    root.unmount();
  }
}
