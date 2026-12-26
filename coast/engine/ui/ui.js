export function makeIcon(art, colors = {}) {
  const rows = art.split("/");
  const w = Math.max(...rows.map(row => row.length));
  const h = rows.length;
  const layers = new Map();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const symbol = row[x];
      if (symbol === "." || symbol === " ") continue;
      if (!layers.has(symbol)) {
        const color = colors[symbol] ?? colors["#"] ?? 0xdedee2;
        layers.set(symbol, { bits: new Uint8Array(w * h), color });
      }
      layers.get(symbol).bits[y * w + x] = 1;
    }
  });
  return { w, h, layers: [...layers.values()] };
}
