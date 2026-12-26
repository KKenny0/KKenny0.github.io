const outline = "#2b1917";
export function sprites(ctx) {
  ctx.lineJoin = ctx.lineCap = "round";
  function path(color, points, width = 0, edge = outline) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2)
      ctx.lineTo(points[i], points[i + 1]);
    if (!width) {
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.strokeStyle = width ? color : edge;
    ctx.lineWidth = width || 1.8;
    ctx.stroke();
  }
  function oval(x, y, rx, ry, color, edge = outline) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
  return { oval, path };
}
