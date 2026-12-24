export function download(blob: Blob, name: string) {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(blob);
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 30000);
}
export async function exportBoard(
  board: SVGSVGElement,
  name: string,
  png: boolean,
) {
  await document.fonts.ready;
  const svg = board.cloneNode(true) as SVGSVGElement;
  svg.querySelectorAll("[data-editor]").forEach((x) => x.remove());
  // Quick downloads are artwork only. Print dimensions are set in Actual size.
  svg.removeAttribute("style");
  const width = 3648,
    height = Math.round(
      (width * svg.viewBox.baseVal.height) / svg.viewBox.baseVal.width,
    );
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  const file = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml;charset=utf-8",
  });
  if (!png) return download(file, name + ".svg");
  const im = new Image(),
    url = URL.createObjectURL(file);
  try {
    im.src = url;
    await im.decode();
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    c.getContext("2d")!.drawImage(im, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      c.toBlob(
        (b) => (b ? resolve(b) : reject(Error("PNG failed"))),
        "image/png",
      ),
    );
    download(blob, name + ".png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
