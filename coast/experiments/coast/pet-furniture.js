export function petFurniture(ctx, { oval, path }) {
  const edge = "#562f21";
  function basket(front, pressure, evening) {
    if (!front) {
      oval(
        evening ? 6 : 3,
        6,
        48,
        15,
        evening ? "#211b3288" : "#361c1666",
        null,
      );
      oval(0, -5, 45, 18, "#bd7738", edge);
      oval(0, -5, 41, 15, "#804628", edge);
      for (let x = -38; x <= 38; x += 4) {
        const y = -5 - Math.round(17 * Math.sqrt(1 - (x / 43) ** 2));
        ctx.fillStyle = x < 12 ? "#ffd290" : "#de9752";
        ctx.fillRect(x, y, 3, 2);
      }
      oval(0, -2, 39, 12, "#efb872", null);
      oval(-3, -4 + pressure * 2, 35, 10 - pressure, "#fff0cb", null);
      for (let x = -28; x <= 28; x += 4) {
        ctx.fillStyle = "#cc925676";
        ctx.fillRect(x, -10 + Math.round((x * x) / 160), 2, 1);
      }
      return;
    }
    ctx.translate(0, Math.round(pressure * 2));
    for (let x = -44; x <= 44; x += 2) {
      const y = Math.round(12 * Math.sqrt(1 - (x / 45) ** 2)) - 6;
      ctx.fillStyle = edge;
      ctx.fillRect(x - 1, y, 3, 10);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle =
          (x + i * 4) % 8 === 0 || (x + 2 + i * 4) % 8 === 0
            ? "#a05d30"
            : ["#ffda87", "#de9143", "#c17b3b"][i];
        ctx.fillRect(x - 1, y + 1 + i * 3, 2, 2);
      }
    }
  }
  function cushion(front, pressure, evening) {
    if (!front) {
      oval(
        evening ? 6 : 3,
        7,
        45,
        16,
        evening ? "#211b3288" : "#371d1966",
        null,
      );
      oval(0, -4, 43, 20, "#24505a", edge);
      oval(-1, -7, 42, 17, "#87bcb2", edge);
      oval(0, -5, 35, 13, "#426e70", null);
      path("#bed7bc", [-39, -12, -29, -18, -19, -20], 2);
      path("#528d88", [23, -16, 32, -13, 39, -6], 3);
      oval(0, -1, 34, 11, "#e6b883", edge);
      oval(-1, -4 + pressure * 2, 32, 9 - pressure, "#fff1cc", null);
      for (let x = -32; x <= 32; x += 5) {
        ctx.fillStyle = "#ecf2d9";
        ctx.fillRect(x, -21 + Math.round((x * x) / 103), 3, 1);
      }
      return;
    }
    ctx.translate(0, Math.round(pressure * 2));
    const lip = [-42, -5, -37, 2, -22, 6, 1, 8, 23, 6, 37, 1, 42, -6];
    path(
      "#386b6e",
      [...lip, 41, 4, 36, 11, 20, 16, 0, 18, -23, 16, -39, 9],
      0,
      edge,
    );
    path("#84b7a8", lip, 5);
    path("#d4e2c5", lip, 1);
    for (let x = -33; x < 34; x += 5) {
      ctx.fillStyle = "#c7e7c3";
      ctx.fillRect(x, 13 - Math.round((x * x) / 209), 3, 1);
    }
    ctx.fillStyle = "#f3ba65";
    ctx.fillRect(17, 8, 7, 6);
    ctx.fillStyle = edge;
    ctx.fillRect(19, 10, 3, 2);
  }
  function feather(swing) {
    ctx.save();
    ctx.translate(551, 428);
    oval(2, 1, 15, 5, "#39170f55", null);
    oval(0, -2, 13, 5, "#a3582c", edge);
    oval(0, -5, 13, 4, "#efb761", edge);
    const x = Math.round(10 + 54 * swing);
    const y = Math.round(-33 - 11 * swing);
    const wire = [0, -6];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      wire.push(
        Math.round(x * t * t) + (i % 2 ? 2 : -2),
        Math.round(-6 + (y + 6) * t),
      );
    }
    path("#49302a", wire, 2);
    ctx.translate(x, y);
    ctx.rotate(swing * 0.85);
    path("#39887b", [0, 0, -10, -8, -10, -18, -4, -15, 1, -8], 0, edge);
    path("#ce653c", [0, 0, 2, -14, 11, -22, 12, -11, 8, -6], 0, edge);
    path("#ffd27d", [0, 0, 8, -15], 1.5);
    path("#ace2ae", [-1, -3, -7, -13], 1.5);
    path("#ffac63", [6, -11, 10, -13], 1);
    oval(0, 0, 4, 4, "#ffbd3f", edge);
    ctx.fillStyle = "#fff1b5";
    ctx.fillRect(-2, -2, 2, 2);
    ctx.restore();
  }
  function ball(x, y, height, spin) {
    oval(
      x + height / 10,
      y + 7,
      8 + height / 20,
      2 + height / 40,
      height > 15 ? "#47221b33" : "#47221b77",
      null,
    );
    ctx.save();
    ctx.translate(x, y - height);
    ctx.rotate(spin);
    ctx.scale(0.78, 0.78);
    oval(0, 0, 10, 10, "#bd3821", edge);
    oval(-1, -2, 9, 8, "#e37949", null);
    path("#8b3424", [-6, 6, -1, 8, 4, 7, 7, 4], 2);
    path("#fff2ba", [-8, -4, -3, 0, 3, 1, 9, -2], 3);
    ctx.fillStyle = "#ffe2ab";
    ctx.fillRect(-4, -7, 4, 2);
    ctx.restore();
  }
  return { basket, cushion, feather, ball };
}
