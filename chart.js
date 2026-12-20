// Graphiques en chandeliers (SVG) construits à partir d'une description courte.
//
// Les prix sont exprimés en « unités » (0 à 100 environ) ; l'axe affiche base + unité × step.
// seq : [départ, cible, [cible, nbBougies, bruit], {o,h,l,c}, {base: n, at, amp}, ...]
//   - nombre ou tableau : jambe de prix jusqu'à la cible (la bougie finale touche exactement la cible)
//   - {o?, h, l, c, pos?} : bougie dessinée à la main (o = clôture précédente par défaut)
//   - {base: n, at, amp} : consolidation de n bougies autour de « at » (± amp)
// Chaque élément k ≥ 1 de seq devient le « pivot » k, référencé par les annotations :
//   marks [{p, t, pos?}], levels [{y, t, k, p0?}], zones [{y1, y2, p0?, p1?, k, t}],
//   lines [{a, b, ext?}], fib {a, b, lv}, hl [{p, n?}]. k (couleur) : d/s (vert), s/r (rouge), n, a (ambre).

const DEFAULTS = { base: 1.08, step: 0.001, dp: 4, per: 5, noise: 0.5, wick: 0.6, seed: 1, sym: 'EUR/USD', tf: 'H4' };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function buildSeries(spec) {
  const o = { ...DEFAULTS, ...spec };
  const r = rng(o.seed);
  const candles = [];
  const pivots = [null];
  let close = o.seq[0];
  let anchor = close;
  let box = null; // dernière bougie dessinée à la main ou consolidation : {h, l}

  const leg = (to, n, nz) => {
    const from = box ? (to > close ? box.l : box.h) : anchor;
    const dir = to >= from ? 1 : -1;
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    const span = Math.max(Math.abs(to - from) / n, 0.25);
    const eps = span * 0.05;
    for (let k = 1; k <= n; k++) {
      const op = close;
      let c, h, l;
      if (k < n) {
        c = clamp(from + (to - from) * (k / n) + (r() * 2 - 1) * span * nz, lo + eps, hi - eps);
        h = Math.min(Math.max(op, c) + r() * span * o.wick, hi - eps);
        l = Math.max(Math.min(op, c) - r() * span * o.wick, lo + eps);
      } else {
        c = clamp(to - dir * span * (0.12 + r() * 0.35), lo + eps, hi - eps);
        if (dir > 0) { h = to; l = Math.max(Math.min(op, c) - r() * span * o.wick, lo + eps); }
        else { l = to; h = Math.min(Math.max(op, c) + r() * span * o.wick, hi - eps); }
      }
      candles.push({ o: op, h: Math.max(h, op, c), l: Math.min(l, op, c), c });
      close = c;
    }
    anchor = to;
    box = null;
    return dir > 0 ? 'high' : 'low';
  };

  for (let k = 1; k < o.seq.length; k++) {
    const st = o.seq[k];
    if (typeof st === 'number' || Array.isArray(st)) {
      const [to, n = o.per, nz = o.noise] = Array.isArray(st) ? st : [st];
      const kind = leg(to, n, nz);
      pivots[k] = { i: candles.length - 1, y: to, kind };
    } else if (st.base) {
      const amp = st.amp ?? 1.5;
      let hi = -Infinity;
      let lo = Infinity;
      for (let j = 0; j < st.base; j++) {
        const op = j === 0 ? close : candles[candles.length - 1].c;
        const c = clamp(st.at + (r() * 2 - 1) * amp * 0.7, st.at - amp, st.at + amp);
        const h = Math.min(Math.max(op, c) + r() * amp * 0.45, st.at + amp);
        const l = Math.max(Math.min(op, c) - r() * amp * 0.45, st.at - amp);
        candles.push({ o: op, h: Math.max(h, op, c), l: Math.min(l, op, c), c });
        hi = Math.max(hi, h, op, c);
        lo = Math.min(lo, l, op, c);
        close = c;
      }
      box = { h: hi, l: lo };
      pivots[k] = { i: candles.length - 1, y: st.at, kind: 'mid', i0: candles.length - st.base };
    } else {
      const c = { o: st.o ?? close, h: st.h, l: st.l, c: st.c };
      c.h = Math.max(c.h, c.o, c.c);
      c.l = Math.min(c.l, c.o, c.c);
      candles.push(c);
      close = c.c;
      box = { h: c.h, l: c.l };
      const top = st.pos ? st.pos === 'top' : c.c < c.o;
      pivots[k] = { i: candles.length - 1, y: top ? c.h : c.l, kind: top ? 'high' : 'low' };
    }
  }
  return { candles, pivots, opts: o };
}

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

const f1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export function renderChart(spec, { w = 720, h = 320 } = {}) {
  const { candles, pivots, opts: o } = buildSeries(spec);
  const N = candles.length;
  const padL = 10;
  const padR = 64;
  const padT = 30;
  const padB = 16;
  const plotR = w - padR;
  const xs = (plotR - padL) / (N + 1.2);
  const X = (i) => padL + xs * (i + 0.8);
  const piv = (p) => {
    const pv = pivots[p];
    if (!pv) throw new Error(`Pivot ${p} inconnu`);
    return pv;
  };
  const xOf = (ref, fallback) => (ref == null ? fallback : X(piv(ref).i));

  let min = Infinity;
  let max = -Infinity;
  for (const c of candles) { min = Math.min(min, c.l); max = Math.max(max, c.h); }
  for (const lv of o.levels || []) { min = Math.min(min, lv.y); max = Math.max(max, lv.y); }
  for (const z of o.zones || []) { min = Math.min(min, z.y1, z.y2); max = Math.max(max, z.y1, z.y2); }
  const margin = (max - min) * 0.1 || 1;
  min -= margin;
  max += margin * 1.4;
  const Y = (v) => padT + ((max - v) / (max - min)) * (h - padT - padB);
  const price = (v) => (o.base + v * o.step).toFixed(o.dp);

  const out = [];
  out.push(`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.alt || `Graphique ${o.sym} ${o.tf}`)}" xmlns="http://www.w3.org/2000/svg">`);

  // Grille et axe des prix
  const tick = niceStep((max - min) / 5);
  for (let v = Math.ceil(min / tick) * tick; v <= max; v += tick) {
    const y = f1(Y(v));
    out.push(`<line class="gl" x1="${padL}" x2="${plotR}" y1="${y}" y2="${y}"/>`);
    out.push(`<text class="ax" x="${plotR + 8}" y="${y + 3}">${price(v)}</text>`);
  }

  // Zones
  for (const z of o.zones || []) {
    const x0 = f1(z.i0 != null ? X(z.i0) - xs / 2 : xOf(z.p0, padL) - (z.p0 != null ? xs / 2 : 0));
    const x1 = f1(z.p1 != null ? X(piv(z.p1).i) + xs / 2 : plotR);
    const y0 = f1(Y(Math.max(z.y1, z.y2)));
    const y1 = f1(Y(Math.min(z.y1, z.y2)));
    out.push(`<rect class="z-${z.k || 'n'}" x="${x0}" y="${y0}" width="${f1(x1 - x0)}" height="${f1(Math.max(y1 - y0, 2))}" rx="2"/>`);
    if (z.t) out.push(`<text class="zt" x="${f1(x0 + 6)}" y="${f1(y0 + 12)}">${esc(z.t)}</text>`);
  }

  // Retracements de Fibonacci
  if (o.fib) {
    const a = piv(o.fib.a);
    const b = piv(o.fib.b);
    const x0 = X(a.i);
    for (const lv of o.fib.lv || [0.382, 0.5, 0.618]) {
      const y = f1(Y(b.y - (b.y - a.y) * lv));
      out.push(`<line class="fb" x1="${f1(x0)}" x2="${plotR}" y1="${y}" y2="${y}"/>`);
      out.push(`<text class="ft" x="${f1(x0 + 4)}" y="${y - 3}">${(lv * 100).toFixed(1).replace('.', ',').replace(',0', '')} %</text>`);
    }
  }

  // Niveaux horizontaux
  for (const lv of o.levels || []) {
    const y = f1(Y(lv.y));
    const k = lv.k || 'n';
    out.push(`<line class="lv ${k}" x1="${f1(xOf(lv.p0, padL))}" x2="${plotR}" y1="${y}" y2="${y}"/>`);
    if (lv.t) out.push(`<text class="lt ${k}" x="${plotR - 4}" y="${y - 5}" text-anchor="end">${esc(lv.t)}</text>`);
  }

  // Lignes de tendance
  for (const ln of o.lines || []) {
    const a = piv(ln.a);
    const b = piv(ln.b);
    const xa = X(a.i);
    const xb = X(b.i);
    let x2 = xb;
    let y2 = b.y;
    if (ln.ext !== false && xb !== xa) {
      x2 = plotR;
      y2 = a.y + ((b.y - a.y) * (plotR - xa)) / (xb - xa);
    }
    out.push(`<line class="tl" x1="${f1(xa)}" y1="${f1(Y(a.y))}" x2="${f1(x2)}" y2="${f1(Y(y2))}"/>`);
  }

  // Bougies mises en évidence
  for (const hl of o.hl || []) {
    const i1 = hl.p != null ? piv(hl.p).i : hl.i1;
    const i0 = hl.p != null ? i1 - (hl.n || 1) + 1 : hl.i0;
    let hi = -Infinity;
    let lo = Infinity;
    for (let i = i0; i <= i1; i++) { hi = Math.max(hi, candles[i].h); lo = Math.min(lo, candles[i].l); }
    const x0 = X(i0) - xs * 0.62;
    const x1 = X(i1) + xs * 0.62;
    out.push(`<rect class="hl" x="${f1(x0)}" y="${f1(Y(hi) - 5)}" width="${f1(x1 - x0)}" height="${f1(Y(lo) - Y(hi) + 10)}" rx="4"/>`);
  }

  // Bougies
  const bw = Math.max(xs * 0.62, 2);
  candles.forEach((c, i) => {
    const cls = c.c >= c.o ? 'up' : 'dn';
    const x = f1(X(i));
    out.push(`<line class="wk ${cls}" x1="${x}" x2="${x}" y1="${f1(Y(c.h))}" y2="${f1(Y(c.l))}" stroke-width="1.2"/>`);
    const top = Y(Math.max(c.o, c.c));
    const hb = Math.max(Y(Math.min(c.o, c.c)) - top, 1.2);
    out.push(`<rect class="${cls}" x="${f1(X(i) - bw / 2)}" y="${f1(top)}" width="${f1(bw)}" height="${f1(hb)}" rx="1"/>`);
  });

  // Repères (A, B, C…)
  for (const m of o.marks || []) {
    let i;
    let up;
    if (m.p != null) {
      const pv = piv(m.p);
      i = pv.i;
      up = m.pos ? m.pos === 'top' : pv.kind !== 'low';
    } else {
      i = m.i;
      up = m.pos !== 'bot';
    }
    const c = candles[i];
    const yy = up ? Y(c.h) - 8 : Y(c.l) + 8;
    const cy = up ? yy - 12 : yy + 12;
    const x = f1(X(i));
    const wd = Math.max(20, 9 + String(m.t).length * 7);
    out.push(`<g class="mk"><line x1="${x}" x2="${x}" y1="${f1(yy)}" y2="${f1(up ? cy + 10 : cy - 10)}"/><rect x="${f1(X(i) - wd / 2)}" y="${f1(cy - 10)}" width="${wd}" height="20" rx="10"/><text x="${x}" y="${f1(cy + 0.5)}">${esc(m.t)}</text></g>`);
  }

  out.push(`<text class="wm" x="${padL + 6}" y="19">${esc(o.sym)} · ${esc(o.tf)}</text>`);
  out.push('</svg>');
  return out.join('');
}
