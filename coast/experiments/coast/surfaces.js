export function furnishSurfaces(world) {
  const offsetX = 290;
  const offsetY = 175;
  const layer = document.createElement("canvas");
  layer.className = "surfaces";
  layer.width = 1110;
  layer.height = 640;
  layer.style.left = offsetX + "px";
  layer.style.top = offsetY + "px";
  layer.setAttribute("aria-hidden", "true");
  world.querySelector("picture").after(layer);
  const ctx = layer.getContext("2d");
  ctx.translate(-offsetX, -offsetY);

  const shadowTint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadowTint.addColorStop(0, "#27112799");
  shadowTint.addColorStop(1, "#38121800");
  const stepFront = ctx.createLinearGradient(0, 11, 0, 23);
  stepFront.addColorStop(0, "#5d2918");
  stepFront.addColorStop(0.48, "#8e441c");
  stepFront.addColorStop(1, "#b15a21");

  function plane(x, y, slope, skew, draw) {
    ctx.save();
    ctx.transform(1, slope, skew, 1, x, y);
    draw();
    ctx.restore();
  }
  function strip(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  function timber(width, depth) {
    for (let i = 0; i < depth * 2; i++) {
      const x = (i * 43) % width;
      strip(
        x,
        (i * 11) % depth,
        Math.min(width - x, 6 + ((i * 17) % 49)),
        1,
        i % 3 === 1 ? "#5a271c28" : "#ffe69827",
      );
    }
    strip(0, depth, width, 2, "#ffd588af");
    strip(0, depth + 2, width, 3, "#481c133b");
    strip(0, depth + 5, width, 1, "#37150895");
  }
  function shadow(x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    strip(-1, -1, 2, 2, shadowTint);
    ctx.restore();
  }
  function listeningSteps() {
    function face(points, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    }
    shadow(819, 503, 59, 11);
    face(
      [
        [804, 418],
        [855, 426],
        [807, 495],
        [788, 492],
      ],
      "#a56941",
    );
    face(
      [
        [805, 422],
        [853, 430],
        [842, 440],
        [798, 434],
      ],
      "#e5ad72",
    );
    for (let step = 0; step < 4; step++) {
      const x = 844 - step * 17;
      const y = 425 + step * 20;
      plane(x, y, 0.157, 0, () => {
        face(
          [
            [0, 0],
            [77, 0],
            [60, 12],
            [-17, 12],
          ],
          "#bd692a",
        );
        face(
          [
            [0, 1],
            [72, 1],
            [57, 10],
            [-15, 10],
          ],
          "#ed9d46",
        );
        face(
          [
            [12, 1],
            [50, 1],
            [33, 10],
            [-4, 10],
          ],
          "#ffc566",
        );
        face(
          [
            [0, 0],
            [19, 0],
            [2, 12],
            [-17, 12],
          ],
          "#80391577",
        );
        strip(-17, 11, 77, 12, stepFront);
        strip(-17, 11, 77, 2, "#ffd888");
        strip(1, 11, 34, 1, "#fff6b7");
        strip(-17, 22, 77, 1, "#703217");
        strip(-17, 13, 13, 9, "#4c1d115a");
        for (let i = 0; i < 13; i++) {
          const u = (i * 19 + step * 3) % 61;
          strip(u - 8, 4 + ((i * 5) % 6), 3 + (i % 9), 1, "#80351235");
          strip(u - 13, 15 + ((i * 3) % 7), 6, 1, "#ffc86925");
        }
      });
    }
    face(
      [
        [803, 419],
        [845, 426],
        [778, 470],
        [778, 452],
      ],
      "#f8cf92",
    );
    face(
      [
        [802, 419],
        [845, 426],
        [840, 430],
        [798, 423],
      ],
      "#ffeabe",
    );
    face(
      [
        [778, 469],
        [845, 426],
        [845, 429],
        [778, 472],
      ],
      "#b67745",
    );
  }
  listeningSteps();
  function brass(x, y, height) {
    strip(x - 3, y + 1, 6, height - 3, "#5c2a11ac");
    strip(x - 2, y, 3, height - 3, "#f0ab43");
    strip(x - 2, y, 1, height - 4, "#fff1b5");
    strip(x - 4, y + height - 4, 8, 3, "#683210");
    strip(x - 3, y + height - 4, 5, 1, "#ffe498");
    shadow(x + 1, y + height, 8, 2);
  }
  for (const post of [[767, 358, 74], [936, 415, 70], [752, 713, 55],
      [766, 690, 32], [779, 665, 31], [791, 643, 30], [801, 622, 31]]) {
    brass(...post);
  }
  plane(354, 478, .112, 0, () => {
    strip(0, 0, 302, 2, "#ffdfa574");
    for (let i = 0; i < 4; i++) {
      const base = i * 74;
      for (let j = 0; j < 2; j++) {
        const top = j * 41;
        strip(base + 8, top + 9, 64, 1, "#ffcf784d");
        strip(base + 9, top + 10, 1, 23, "#ffdf8940");
        strip(base + 10, top + 34, 60, 1, "#38141b77");
        strip(base + 71, top + 11, 1, 23, "#4b231873");
      }
    }
  });
  for (const [x, y, width, slope] of [
    [492, 372, 53, .23], [963, 324, 45, -.05], [1068, 360, 45, .1],
  ]) {
    plane(x, y, slope, 0, () => {
      strip(0, 0, width, 1, "#ffd89d66");
      for (let u = 2; u < width - 1; u += 4) strip(u, 2, 2, 1, "#ecd49899");
    });
  }
  plane(310, 697, .105, 0, () => {
    for (let x = 0; x < 298; x += 7) {
      strip(x, 6, 1, 50, "#39130829");
      strip(x + 1, 6, 1, 50, "#ffcf6d26");
    }
    strip(15, 59, 283, 3, "#501a1444");
  });
  for (const [x, y, w, h] of [
    [465, 402, 40, 7],
    [533, 391, 66, 10],
    [631, 329, 30, 6],
    [1003, 387, 46, 9],
    [1112, 405, 48, 8],
    [1237, 276, 32, 4],
    [402, 681, 49, 9],
    [636, 666, 24, 6],
    [338, 684, 39, 6],
    [1087, 710, 37, 7],
    [1188, 694, 30, 8],
    [965, 667, 38, 5],
    [1350, 685, 34, 9],
    [494, 395, 11, 3], [552, 409, 12, 3], [596, 388, 10, 3],
    [1021, 395, 39, 6], [1103, 410, 28, 5], [639, 797, 42, 6],
    [680, 498, 20, 4], [890, 728, 24, 6], [846, 676, 18, 4],
    [1068, 701, 30, 5], [1144, 675, 23, 4], [1338, 405, 27, 4],
  ])
    shadow(x, y, w, h);

  plane(313, 682, 0.093, -0.75, () => timber(307, 7));
  plane(455, 684, 0.09, -0.91, () => {
    for (let i = 0; i < 4; i++)
      strip(0, i, 94 - i, 1, i % 2 ? "#75452999" : "#ffe7b8c4");
  });
  plane(554, 181, 0.1, 0, () => timber(117, 7));
  plane(1050, 260, 0.094, 0, () => timber(201, 7));

  plane(673, 617, 0.095, 0, () => {
    for (let j = 0; j < 4; j++) strip(0, 3 * j, 70, 1, "#ffeac48c");
  });

  for (const [x, y, width, slope] of [
    [406, 413, 206, 0.11],
    [933, 386, 179, 0.12],
    [957, 698, 277, 0.13],
  ]) {
    plane(x, y, slope, 0, () => {
      strip(0, 0, width, 2, "#48261950");
      strip(0, -2, width, 1, "#ffe2ac99");
      for (let i = 0; i < width; i += 5) strip(i, -4, 2, 4, "#ffefcc77");
    });
  }

  plane(638, 230, 0.1, 0, () => {
    strip(0, 37, 25, 2, "#291614");
    strip(0, 35, 24, 2, "#dda558");
    strip(1, 17, 3, 19, "#ffcc78");
    strip(4, 19, 2, 16, "#955023");
    for (let i = 0; i < 15; i++) {
      strip(5 + i, 20 + i, 2, 2, "#ffc164");
      strip(5 + i, 22 + i, 1, 1, "#81431c");
    }
  });
  plane(1107, 249, 0.04, 0, () => {
    ctx.scale(1, 0.29);
    for (const r of [12, 15, 18, 21, 23, 26, 28]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r, 0, 0, 2 * Math.PI);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#c7bdcd49";
      ctx.stroke();
    }
    for (const angle of [-2.5, 0.64]) {
      ctx.beginPath();
      ctx.arc(0, 0, 27, angle, angle + 0.32);
      ctx.arc(0, 0, 11, angle + 0.32, angle, true);
      ctx.fillStyle = "#ffecc63d";
      ctx.fill();
    }
    strip(-1, -2, 2, 5, "#fff2b1");
  });
  for (const [x, y] of [
    [1010, 216],
    [1291, 241],
  ]) {
    for (const offset of [0, 25, 50]) {
      ctx.beginPath();
      ctx.arc(x, y + offset, 8, 3.42, 4.84);
      ctx.strokeStyle = "#ffd5a858";
      ctx.stroke();
    }
  }
}
