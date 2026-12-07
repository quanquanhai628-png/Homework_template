// 所有路径点保留录音时刻 t（秒）；空间位置不能替代时间。
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export function pathD(points) {
  return points.map((p, i) => (i && !p.break ? 'L' : 'M') +
    (12 + p.x * 336).toFixed(1) + ' ' + (10 + p.y * 170).toFixed(1)).join(' ');
}
export function pointAtTime(points, time) {
  if (!points.length) return { x: .5, y: .5, t: time };
  if (time <= points[0].t) return points[0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (b.t >= time) {
      if (b.break) return a;
      const f = clamp((time - a.t) / Math.max(.0001, b.t - a.t));
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, t: time };
    }
  }
  return points.at(-1);
}
export function nearestPoint(points, position, previousTime) {
  let best = null;
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i];
    if (b.break) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    const f = clamp(((position.x - a.x) * dx + (position.y - a.y) * dy) / (dx * dx + dy * dy || 1));
    const x = a.x + dx * f, y = a.y + dy * f, t = a.t + (b.t - a.t) * f;
    const distance = Math.hypot(position.x - x, position.y - y);
    // 在自交点附近优先保留刚才正在听的分支，避免来回跳。
    const score = distance + (Number.isFinite(previousTime) ? Math.min(.025, Math.abs(t - previousTime) * .004) : 0);
    if (!best || score < best.score) best = { x, y, t, distance, score };
  }
  return best;
}
export function validatePath(points, duration) {
  if (!Array.isArray(points) || points.length < 3 || points.length > 2400) throw new Error('경로가 너무 짧거나 길어요.');
  let last = -1;
  return points.map(p => {
    if (![p.x, p.y, p.t].every(Number.isFinite) || p.t < last || p.t < 0 || p.t > duration + .1 ||
        p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) throw new Error('이름 경로를 읽을 수 없어요.');
    last = p.t;
    return { x: p.x, y: p.y, t: p.t, ...(p.break ? { break: true } : {}) };
  });
}
export function hasMovement(points) {
  if (points.length < 3) return false;
  return Math.hypot(Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x)),
    Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))) > .04;
}
export function makeDemoPath(duration, variant = 0) {
  return Array.from({ length: 121 }, (_, i) => {
    const f = i / 120;
    return { x: clamp(.08 + f * .82 + Math.sin(f * Math.PI * 3) * .11),
      y: clamp(.5 + Math.sin(f * Math.PI * (variant ? 3 : 2.5)) * .32),
      t: f * duration };
  });
}
export function segmentAround(time, duration, width = .55) {
  const from = clamp(time - width / 2, 0, Math.max(0, duration - Math.min(width, duration)));
  return [from, Math.min(duration, from + width)];
}
