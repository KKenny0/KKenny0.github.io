export function cut(source, points) {
  const layer = document.createElement("canvas");
  layer.width = source.width;
  layer.height = source.height;
  const paint = layer.getContext("2d");
  paint.save();
  paint.beginPath();
  for (let i = 0; i < points.length; i += 2)
    paint.lineTo(points[i], points[i + 1]);
  paint.closePath();
  paint.clip();
  paint.drawImage(source, 0, 0);
  paint.restore();
  return layer;
}

export function place(ctx, layer, originX, originY, x, y, angle) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.drawImage(layer, -originX, -originY);
  ctx.restore();
}

export function joint(layer, x, y, endX, endY) {
  const angle = Math.atan2(endY - y, endX - x);
  const length = Math.hypot(endX - x, endY - y);
  return (ctx, startX, startY, tipX, tipY) => {
    const dx = tipX - startX;
    const dy = tipY - startY;
    ctx.save();
    ctx.translate(Math.round(startX), Math.round(startY));
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(Math.hypot(dx, dy) / length, 1);
    ctx.rotate(-angle);
    ctx.drawImage(layer, -x, -y);
    ctx.restore();
  };
}

export function gaze(ctx, eyes, dx, dy, openness) {
  for (const [x, y, angle, width] of eyes) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (width) ctx.scale(width, width);
    ctx.fillStyle = "#ffcc97";
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 5.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const height = Math.round(5 * openness);
    const top = Math.round(dy - height / 2);
    if (height) {
      ctx.fillStyle = "#ffebca";
      ctx.fillRect(-4, top, 8, height);
      const iris = Math.round(dx) - 2;
      ctx.fillStyle = "#412219";
      ctx.fillRect(iris, top, 4, height);
      ctx.fillStyle = "#8d512e";
      ctx.fillRect(iris + 1, top + height - 1, 2, 1);
      if (height >= 4) {
        ctx.fillStyle = "#ffecd1";
        ctx.fillRect(iris + 1, top + 1, 1, 1);
      }
    }
    ctx.fillStyle = "#482419";
    ctx.fillRect(-4, top, 8, 1);
    if (height < 2) ctx.fillRect(-2, top + 1, 4, 1);
    ctx.restore();
  }
}

export function turnPoint([x, y], angle, [originX, originY]) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [originX + x * cos - y * sin, originY + x * sin + y * cos];
}

function armSegment(ctx, [x, y], [endX, endY], upper, outline) {
  const length = Math.hypot(endX - x, endY - y);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(endY - y, endX - x));
  const wrist = upper ? 7 : 5;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.quadraticCurveTo(length * 0.34, -8, length, -wrist);
  ctx.arc(length, 0, wrist, -Math.PI / 2, Math.PI / 2);
  ctx.quadraticCurveTo(length * 0.4, 8, 0, 7);
  ctx.arc(0, 0, 7, Math.PI / 2, Math.PI * 1.5);
  if (outline) {
    ctx.strokeStyle = "#301a14";
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    ctx.fillStyle = "#ea9c61";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-3, -7, 3, -7);
    ctx.lineTo(length, 1 - wrist);
    ctx.lineTo(length + 2, wrist - 3);
    ctx.quadraticCurveTo(length * 0.45, 5, 1, 4);
    ctx.quadraticCurveTo(-4, 3, -4, -2);
    ctx.fillStyle = "#ffca90";
    ctx.fill();
    ctx.fillStyle = "#ffdea4";
    ctx.fillRect(1, -4, Math.round(length * 0.6), 2);
  }
  ctx.restore();
}

export function arm(ctx, sleeve, shoulder, elbow, wrist, size) {
  ctx.save();
  ctx.translate(...shoulder);
  ctx.scale(size, size);
  const relative = ([x, y]) => [
    (x - shoulder[0]) / size,
    (y - shoulder[1]) / size,
  ];
  const bend = relative(elbow);
  const end = relative(wrist);
  for (const outline of [true, false]) {
    armSegment(ctx, [0, 0], bend, true, outline);
    armSegment(ctx, bend, end, false, outline);
  }
  ctx.rotate(Math.atan2(bend[1], bend[0]) - Math.PI / 2);
  ctx.drawImage(sleeve, -86, -92);
  ctx.restore();
}
