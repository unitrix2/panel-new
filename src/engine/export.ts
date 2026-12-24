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
  const h = svg.viewBox.baseVal.height;
  svg.setAttribute("width", png ? "3660" : "1220mm");
  svg.setAttribute("height", png ? String(h * 3) : h + "mm");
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
    c.width = 3660;
    c.height = h * 3;
    c.getContext("2d")!.drawImage(im, 0, 0);
    c.toBlob((b) => (b ? download(b, name + ".png") : alert("Try SVG export")));
  } finally {
    URL.revokeObjectURL(url);
  }
}
