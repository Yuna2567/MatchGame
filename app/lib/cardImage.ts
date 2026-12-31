// Draws the 通關賀卡 as a PNG in the browser, to share or save. The scene and
// the player come from the SVGs already on the card; the writing is drawn on
// the canvas, because an SVG used as a picture can't see the page's fonts.

const W = 1080;
const H = 1440;
const SCENE = { x: 80, y: 262, w: 920, h: 480 };
const COPIED = ["fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "opacity", "stop-color", "stop-opacity", "clip-path", "display"];

/** An SVG on the page as a picture of its own, with every colour written out and its text left off. */
async function svgPicture(svg: SVGSVGElement, w: number, h: number): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = svg.querySelectorAll<SVGElement>("*");
  copy.querySelectorAll<SVGElement>("*").forEach((el, i) => {
    const style = getComputedStyle(from[i]);
    el.removeAttribute("class");
    el.setAttribute("style", COPIED.map((p) => `${p}:${style.getPropertyValue(p)}`).join(";"));
  });
  copy.querySelectorAll("text").forEach((t) => t.remove());
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  return img;
}

/** `card` holds the drawings: [data-card-scene] and [data-card-player]. */
export async function cardImage(card: HTMLElement, { title, nick, places, date }: { title: string; nick: string; places: string[]; date: string }): Promise<Blob> {
  const scene = card.querySelector<SVGSVGElement>("[data-card-scene] svg")!;
  const player = card.querySelector<SVGSVGElement>("svg[data-card-player]")!;
  const family = getComputedStyle(card.querySelector(".hd-hand")!).fontFamily;
  await document.fonts.load(`40px ${family}`, `慈濟島${title}${nick}${places.join("")}`).catch(() => {});

  const probe = card.appendChild(document.createElement("i"));
  const colour = (name: string) => {
    probe.style.color = `var(${name})`;
    return getComputedStyle(probe).color;
  };
  const pink = colour("--tc-pink-card");
  const coral = colour("--tc-coral");
  const blue = colour("--tc-blue");
  const yellow = colour("--tc-yellow");
  const ink = colour("--tc-ink");
  probe.remove();

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  /** Centred writing; `gap` is the space between letters (older Safari has no letterSpacing). */
  const write = (text: string, x: number, y: number, size: number, fill: string, gap = 0) => {
    c.font = `${size}px ${family}`;
    c.fillStyle = fill;
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    const letters = [...text];
    const widths = letters.map((l) => c.measureText(l).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (letters.length - 1);
    let at = x - total / 2;
    letters.forEach((l, i) => {
      c.fillText(l, at, y);
      at += widths[i] + gap;
    });
    return total;
  };
  const lines = (d: string, x: number, y: number, scale: number, stroke: string, width: number) => {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke(new Path2D(d));
    c.restore();
  };

  c.fillStyle = pink;
  c.fillRect(0, 0, W, H);
  const star = "M0.4 -8.8L-0.3 8.6M-8.6 0.6L8.8 -0.4M-6.2 -5.9L6.4 6.1M-5.8 6.3L6.1 -6";
  for (const [x, y, s] of [[70, 70, 2.4], [W - 70, 70, 2.4], [70, H - 70, 1.8], [W - 70, H - 70, 1.8]]) lines(star, x, y, s, coral, 2.1);
  write("慈濟島", W / 2, 96, 38, blue, 16);
  write(title, W / 2, 200, 92, coral, 12);
  lines("M4 8.5C30 6.5 58 5.2 80 4.6c-10 2.4-14 4.6-7 5.2 9 .5 30-2.6 50-3.8 12-.7 22-1.2 33-1.4", W / 2 - 180, 214, 2.25, coral, 1.8);

  const { x, y, w, h } = SCENE;
  c.save();
  c.beginPath();
  c.moveTo(x + 48, y);
  c.arcTo(x + w, y, x + w, y + h, 48);
  c.arcTo(x + w, y + h, x, y + h, 48);
  c.arcTo(x, y + h, x, y, 48);
  c.arcTo(x, y, x + w, y, 48);
  c.clip();
  c.drawImage(await svgPicture(scene, w, h), x, y, w, h);
  // The sign on the building, put back in the page's font (the picture is xMidYMax meet).
  const view = scene.viewBox.baseVal;
  const k = Math.min(w / view.width, h / view.height);
  const toView = scene.getScreenCTM()!.inverse();
  for (const t of scene.querySelectorAll("text")) {
    const m = toView.multiply(t.getScreenCTM()!);
    const at = new DOMPoint(t.x.baseVal[0]?.value ?? 0, t.y.baseVal[0]?.value ?? 0).matrixTransform(m);
    const style = getComputedStyle(t);
    const size = parseFloat(style.fontSize) * m.a * k;
    write(t.textContent ?? "", x + w / 2 + (at.x - (view.x + view.width / 2)) * k, y + h + (at.y - (view.y + view.height)) * k, size, style.fill, (parseFloat(style.letterSpacing) || 0) * m.a * k);
  }
  const ph = h * 0.54;
  const pw = (ph * player.viewBox.baseVal.width) / player.viewBox.baseVal.height;
  c.drawImage(await svgPicture(player, pw, ph), x + w * 0.17 - pw / 2, y + h - ph, pw, ph);
  c.restore();

  write(nick, W / 2, 826, 54, blue, 3);
  const r = 64;
  const rows = Math.ceil(places.length / 3);
  places.forEach((place, i) => {
    const row = Math.floor(i / 3);
    const inRow = Math.min(3, places.length - row * 3);
    c.save();
    c.translate(W / 2 + ((i % 3) - (inRow - 1) / 2) * 260, (rows > 1 ? 928 : 1000) + row * 148);
    c.rotate((-8 * Math.PI) / 180);
    c.fillStyle = coral;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgb(255 255 255 / 0.7)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, r - 8, 0, Math.PI * 2);
    c.stroke();
    write(place, 0, -3, 24, "#ffffff");
    write("過關", 0, 26, 24, "#ffffff");
    c.restore();
  });

  // The blessing, with 滿滿的福氣 marked in yellow.
  const parts = ["把", "滿滿的福氣", "帶回家！"];
  c.font = `42px ${family}`;
  const wide = parts.map((p) => c.measureText(p).width);
  const left = W / 2 - (wide[0] + wide[1] + wide[2]) / 2;
  c.fillStyle = yellow;
  c.fillRect(left + wide[0] - 4, 1212, wide[1] + 8, 18);
  c.fillStyle = blue;
  c.textAlign = "left";
  c.fillText(parts.join(""), left, 1225);
  c.globalAlpha = 0.65;
  write(date, W / 2, 1296, 28, ink, 1);
  write(window.location.host, W / 2, 1366, 28, ink, 1);

  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("no picture"))), "image/png"));
}
