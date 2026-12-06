import React from 'react';
import {continueRender, delayRender, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/*
 * Kit de estilo "Fábula": animación 2D plana tipo muñequito.
 * - Cabeza blanca grande, cuerpo chico con ropa de color, brazos y piernas como líneas negras.
 * - Contorno negro grueso y uniforme; caras con ojos de punto y cejas gruesas muy expresivas.
 * - Fondos planos: apagados en interiores, más vivos afuera.
 * - Cortes cada 1,5-3 s y zooms de golpe ("punch-in") para remarcar caras.
 * - Subtítulos palabra por palabra: Montserrat Black blanca con borde negro, rebote al aparecer.
 */

export const NEGRO = '#1b1b1b';
export const BLANCO = '#ffffff';
export const FUENTE = '"Montserrat", "Inter Display", sans-serif';
export const TRAZO = 6;

// ---------- fuentes ----------
const FUENTES: [string, string, string][] = [
  ['Montserrat', 'montserrat-latin-600-normal.woff2', '600'],
  ['Montserrat', 'montserrat-latin-800-normal.woff2', '800'],
  ['Montserrat', 'montserrat-latin-900-normal.woff2', '900'],
];
if (typeof window !== 'undefined' && typeof FontFace !== 'undefined') {
  const h = delayRender('fuentes fabula');
  Promise.all(FUENTES.map(([fam, file, weight]) => new FontFace(fam, `url(${staticFile(`fonts/${file}`)})`, {weight}).load().then((f) => document.fonts.add(f))))
    .then(() => continueRender(h))
    .catch(() => continueRender(h));
}

// ---------- muñeco ----------
export type Emocion = 'neutral' | 'feliz' | 'sorpresa' | 'miedo' | 'enojo' | 'triste' | 'muerto' | 'relajado' | 'cansado';
export type Pose = 'parado' | 'camina' | 'corre' | 'brazosArriba' | 'mirabrazo' | 'sentado' | 'paga' | 'señala' | 'cae' | 'jarra';
export type Pelo = 'corto' | 'largo' | 'pelado' | 'canoso' | 'rulos';

type Angulos = {bi: [number, number]; bd: [number, number]; pi: [number, number]; pd: [number, number]; inclina: number; cadera: number};

const poseAngulos = (pose: Pose, fase: number): Angulos => {
  const s = Math.sin(fase);
  switch (pose) {
    case 'camina':
      return {bi: [-22 * s, -10], bd: [22 * s, -10], pi: [26 * s, Math.max(0, -s) * 30], pd: [-26 * s, Math.max(0, s) * 30], inclina: 0, cadera: 0};
    case 'corre':
      return {bi: [-55 * s, -70], bd: [55 * s, -70], pi: [42 * s, 20 + Math.max(0, -s) * 60], pd: [-42 * s, 20 + Math.max(0, s) * 60], inclina: 8, cadera: 0};
    case 'brazosArriba':
      return {bi: [-155, -10], bd: [155, 10], pi: [6, 0], pd: [-6, 0], inclina: 0, cadera: 0};
    case 'mirabrazo':
      return {bi: [-60, -80], bd: [80, 20], pi: [4, 0], pd: [-4, 0], inclina: 4, cadera: 0};
    case 'sentado':
      return {bi: [-20, -40], bd: [30, 40], pi: [82, -82], pd: [78, -78], inclina: 0, cadera: 1};
    case 'paga':
      return {bi: [-12, -6], bd: [85, 5], pi: [4, 0], pd: [-4, 0], inclina: 3, cadera: 0};
    case 'señala':
      return {bi: [-14, -8], bd: [100, 0], pi: [5, 0], pd: [-5, 0], inclina: 0, cadera: 0};
    case 'jarra':
      return {bi: [-40, 110], bd: [40, -110], pi: [10, 0], pd: [-10, 0], inclina: 0, cadera: 0};
    case 'cae':
      return {bi: [-120, -20], bd: [120, 20], pi: [15, 0], pd: [-15, 0], inclina: 0, cadera: 0};
    default:
      return {bi: [-12, -6], bd: [12, 6], pi: [4, 0], pd: [-4, 0], inclina: 0, cadera: 0};
  }
};

const rad = (g: number) => (g * Math.PI) / 180;
/** extremidad de dos segmentos: ángulos desde la vertical hacia abajo */
const extremidad = (x: number, y: number, a1: number, a2: number, l1: number, l2: number) => {
  const x1 = x + Math.sin(rad(a1)) * l1;
  const y1 = y + Math.cos(rad(a1)) * l1;
  const x2 = x1 + Math.sin(rad(a1 + a2)) * l2;
  const y2 = y1 + Math.cos(rad(a1 + a2)) * l2;
  return {d: `M${x} ${y} L${x1} ${y1} L${x2} ${y2}`, fin: {x: x2, y: y2}};
};

export const Muneco: React.FC<{
  x: number;
  y: number;
  escala?: number;
  ropa?: string;
  pelo?: Pelo;
  colorPelo?: string;
  emocion?: Emocion;
  pose?: Pose;
  sentido?: number;
  /** velocidad de la caminata/corrida */
  ritmo?: number;
  /** 1 = normal; >1 estira, <1 aplasta (squash & stretch) */
  estirar?: number;
  anteojos?: boolean;
  baston?: boolean;
  corbata?: string;
  gris?: number;
  mira?: number;
  hablando?: boolean;
  children?: React.ReactNode;
}> = ({x, y, escala = 1, ropa = '#e5ac32', pelo = 'corto', colorPelo = '#4a2a22', emocion = 'neutral', pose = 'parado', sentido = 1, ritmo = 1, estirar = 1, anteojos, baston, corbata, gris = 0, mira = 0, hablando = false, children}) => {
  const frame = useCurrentFrame();
  const fase = (frame / 30) * Math.PI * 2 * (pose === 'corre' ? 2.2 : 1.6) * ritmo;
  const a = poseAngulos(pose, fase);
  const rebote = pose === 'camina' || pose === 'corre' ? Math.abs(Math.sin(fase)) * (pose === 'corre' ? 16 : 7) : Math.sin(frame / 18 + x) * 2;
  const s = sentido >= 0 ? 1 : -1;
  const sentadoY = a.cadera ? 80 : 0;
  const cadY = -175 + sentadoY - rebote;
  const hombroY = -300 + sentadoY - rebote;
  const cabezaY = -405 + sentadoY - rebote;
  const parpado = (frame + Math.round(x * 3)) % 100 < 4 && emocion !== 'muerto' && emocion !== 'relajado';
  const bocaAbierta = hablando ? Math.abs(Math.sin(frame / 2.3)) : 0;

  const bi = extremidad(-40, hombroY, a.bi[0], a.bi[1], 78, 72);
  const bd = extremidad(40, hombroY, a.bd[0], a.bd[1], 78, 72);
  const pi = extremidad(-22, cadY, a.pi[0], a.pi[1], 92, 88);
  const pd = extremidad(22, cadY, a.pd[0], a.pd[1], 92, 88);

  // cara
  const ex = 26;
  const ey = cabezaY - 4;
  const cejas: Record<Emocion, [number, number]> = {
    neutral: [0, 0], feliz: [-4, 4], sorpresa: [-14, 0], miedo: [-10, -14], enojo: [6, 16], triste: [-6, -14], muerto: [0, 0], relajado: [2, 0], cansado: [4, -8],
  };
  const [ceY, ceRot] = cejas[emocion];
  const ojo = (ox: number) => {
    const cx = ox + mira * 6;
    if (emocion === 'muerto') return <path d={`M${ox - 9} ${ey - 9} l18 18 m0 -18 l-18 18`} stroke={NEGRO} strokeWidth={6} strokeLinecap="round" />;
    if (parpado || emocion === 'relajado') return <path d={`M${ox - 10} ${ey} q10 ${emocion === 'relajado' ? -2 : 6} 20 0`} stroke={NEGRO} strokeWidth={6} fill="none" strokeLinecap="round" />;
    if (emocion === 'feliz') return <path d={`M${ox - 10} ${ey + 4} q10 -16 20 0`} stroke={NEGRO} strokeWidth={6} fill="none" strokeLinecap="round" />;
    if (emocion === 'cansado') return <g><circle cx={cx} cy={ey + 2} r={7} fill={NEGRO} /><path d={`M${ox - 11} ${ey - 4} h22`} stroke={NEGRO} strokeWidth={5} strokeLinecap="round" /></g>;
    if (emocion === 'sorpresa' || emocion === 'miedo') return <g><circle cx={ox} cy={ey} r={13} fill={BLANCO} stroke={NEGRO} strokeWidth={4} /><circle cx={cx} cy={ey} r={5.5} fill={NEGRO} /></g>;
    return <circle cx={cx} cy={ey} r={8} fill={NEGRO} />;
  };
  const boca = (() => {
    const by = cabezaY + 36;
    if (hablando && emocion !== 'muerto') return <ellipse cx={0} cy={by} rx={12} ry={4 + bocaAbierta * 10} fill={NEGRO} />;
    switch (emocion) {
      case 'feliz':
        return <g><path d={`M-22 ${by - 6} q22 34 44 0 z`} fill={NEGRO} /><path d={`M-16 ${by - 3} h32`} stroke={BLANCO} strokeWidth={5} /></g>;
      case 'relajado':
        return <path d={`M-14 ${by} q14 12 28 0`} stroke={NEGRO} strokeWidth={6} fill="none" strokeLinecap="round" />;
      case 'sorpresa':
        return <ellipse cx={0} cy={by + 4} rx={11} ry={15} fill={NEGRO} />;
      case 'miedo':
        return <path d={`M-20 ${by + 4} q5 -8 10 0 t10 0 t10 0 t10 0`} stroke={NEGRO} strokeWidth={5} fill="none" strokeLinecap="round" />;
      case 'enojo':
        return <path d={`M-18 ${by + 6} q18 -12 36 0`} stroke={NEGRO} strokeWidth={6} fill="none" strokeLinecap="round" />;
      case 'triste':
      case 'cansado':
        return <path d={`M-16 ${by + 8} q16 -14 32 0`} stroke={NEGRO} strokeWidth={6} fill="none" strokeLinecap="round" />;
      case 'muerto':
        return <path d={`M-14 ${by + 4} h28`} stroke={NEGRO} strokeWidth={6} strokeLinecap="round" />;
      default:
        return <path d={`M-12 ${by + 2} h24`} stroke={NEGRO} strokeWidth={6} strokeLinecap="round" />;
    }
  })();
  const cp = pelo === 'canoso' ? '#d9d9d9' : colorPelo;
  const peloForma = (() => {
    const cy = cabezaY;
    if (pelo === 'pelado') return null;
    if (pelo === 'largo')
      return <path d={`M-74 ${cy + 40} C-86 ${cy - 70} -40 ${cy - 96} 6 ${cy - 90} C60 ${cy - 92} 92 ${cy - 50} 76 ${cy + 50} L60 ${cy + 20} C58 ${cy - 30} 30 ${cy - 52} -6 ${cy - 52} C-40 ${cy - 46} -60 ${cy - 20} -60 ${cy + 20} Z`} fill={cp} stroke={NEGRO} strokeWidth={TRAZO} strokeLinejoin="round" />;
    if (pelo === 'rulos')
      return <g>{[-56, -30, -2, 26, 52].map((rx, k) => <circle key={k} cx={rx} cy={cy - 66 + Math.abs(rx) * 0.2} r={24} fill={cp} stroke={NEGRO} strokeWidth={TRAZO - 1} />)}</g>;
    if (pelo === 'canoso')
      return <g><path d={`M-70 ${cy - 6} q-6 -36 14 -50 M70 ${cy - 6} q6 -36 -14 -50`} stroke={NEGRO} strokeWidth={TRAZO} fill={cp} /><path d={`M-62 ${cy - 30} q-12 -12 4 -26 M62 ${cy - 30} q12 -12 -4 -26`} fill="none" stroke={NEGRO} strokeWidth={4} /></g>;
    return <path d={`M-70 ${cy - 4} C-80 ${cy - 80} 10 ${cy - 108} 56 ${cy - 70} C74 ${cy - 54} 76 ${cy - 30} 70 ${cy - 6} C56 ${cy - 40} 20 ${cy - 46} -10 ${cy - 44} C-40 ${cy - 44} -60 ${cy - 30} -70 ${cy - 4} Z`} fill={cp} stroke={NEGRO} strokeWidth={TRAZO} strokeLinejoin="round" />;
  })();

  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, filter: gris ? `grayscale(${gris}) opacity(${1 - gris * 0.45})` : undefined}}>
      <svg width={1} height={1} style={{overflow: 'visible', position: 'absolute', left: 0, top: 0}}>
        <g transform={`scale(${escala * s} ${escala}) scale(${1 / Math.sqrt(estirar)} ${estirar})`}>
          <ellipse cx={0} cy={6} rx={70} ry={10} fill="rgba(0,0,0,0.12)" />
          <g transform={`rotate(${a.inclina} 0 ${cadY})`}>
            {/* piernas */}
            {[pi, pd].map((p, k) => (
              <g key={k}>
                <path d={p.d} stroke={NEGRO} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <ellipse cx={p.fin.x + 10} cy={p.fin.y + 2} rx={17} ry={9} fill={NEGRO} />
              </g>
            ))}
            {/* brazo de atrás */}
            <path d={bi.d} stroke={NEGRO} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* torso */}
            <ellipse cx={0} cy={(hombroY + cadY) / 2 + 6} rx={58} ry={(cadY - hombroY) / 2 + 26} fill={ropa} stroke={NEGRO} strokeWidth={TRAZO} />
            {corbata && <path d={`M0 ${hombroY + 8} l-10 14 l10 52 l10 -52 z`} fill={corbata} stroke={NEGRO} strokeWidth={4} strokeLinejoin="round" />}
            {/* brazo de adelante */}
            <path d={bd.d} stroke={NEGRO} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {children && <g transform={`translate(${bd.fin.x} ${bd.fin.y})`}>{children}</g>}
            {baston && <path d={`M${bi.fin.x} ${bi.fin.y} L${bi.fin.x - 6} ${6} M${bi.fin.x} ${bi.fin.y} q-4 -22 18 -20`} stroke="#7a4b2a" strokeWidth={8} fill="none" strokeLinecap="round" />}
            {/* cabeza */}
            <ellipse cx={0} cy={cabezaY} rx={74} ry={80} fill={BLANCO} stroke={NEGRO} strokeWidth={TRAZO} />
            {peloForma}
            <g transform={`translate(10 0)`}>
              {ojo(-ex)}
              {ojo(ex)}
              <path d={`M${-ex - 14} ${ey - 26 + ceY} l28 0`} stroke={NEGRO} strokeWidth={8} strokeLinecap="round" transform={`rotate(${ceRot} ${-ex} ${ey - 26 + ceY})`} />
              <path d={`M${ex - 14} ${ey - 26 + ceY} l28 0`} stroke={NEGRO} strokeWidth={8} strokeLinecap="round" transform={`rotate(${-ceRot} ${ex} ${ey - 26 + ceY})`} />
              {boca}
              {anteojos && (
                <g>
                  <rect x={-ex - 20} y={ey - 13} width={38} height={24} rx={8} fill={NEGRO} />
                  <rect x={ex - 18} y={ey - 13} width={38} height={24} rx={8} fill={NEGRO} />
                  <path d={`M${-ex + 18} ${ey - 4} h${2 * ex - 36}`} stroke={NEGRO} strokeWidth={5} />
                </g>
              )}
              {(emocion === 'miedo' || emocion === 'cansado') && <path d={`M58 ${cabezaY - 30} q-8 16 0 22 q8 -6 0 -22 z`} fill="#8fd6f5" stroke={NEGRO} strokeWidth={3} />}
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};

// ---------- subtítulos palabra por palabra ----------
export type Palabra = {w: string; s: number; e: number};

/** agrupa palabras en frases cortas (máx. 4 palabras o corte en pausa / puntuación) */
export const agrupar = (palabras: Palabra[], max = 4) => {
  const grupos: Palabra[][] = [];
  let actual: Palabra[] = [];
  palabras.forEach((p, i) => {
    actual.push(p);
    const sig = palabras[i + 1];
    const corte = actual.length >= max || /[.,;:?!…]$/.test(p.w) || (sig && sig.s - p.e > 0.35) || !sig;
    if (corte) {
      grupos.push(actual);
      actual = [];
    }
  });
  return grupos;
};

export const Subtitulos: React.FC<{palabras: Palabra[]; y?: number; resaltar?: string; ocultarDesde?: number}> = ({palabras, y = 1370, resaltar = '#ffd23f', ocultarDesde = Infinity}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const grupos = React.useMemo(() => agrupar(palabras), [palabras]);
  if (t >= ocultarDesde) return null;
  const g = grupos.find((gr, i) => t >= gr[0].s - 0.05 && (t < (grupos[i + 1]?.[0].s ?? Infinity) - 0.05) && t < gr[gr.length - 1].e + 0.6);
  if (!g) return null;
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: y, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 48px', textAlign: 'center'}}>
      {g.map((p, k) => {
        if (t < p.s - 0.05) return null;
        const pp = spring({frame: frame - Math.round((p.s - 0.05) * fps), fps, config: {damping: 9, stiffness: 300}});
        const activa = t >= p.s - 0.05 && t < p.e + 0.05;
        return (
          <span
            key={k}
            style={{
              display: 'inline-block', fontFamily: FUENTE, fontWeight: 900, fontSize: 84, lineHeight: 1.15, letterSpacing: 0,
              color: activa ? resaltar : BLANCO, WebkitTextStroke: `13px ${NEGRO}`, paintOrder: 'stroke fill',
              textShadow: '0 8px 0 rgba(0,0,0,0.35)', transform: `scale(${interpolate(pp, [0, 1], [0.4, 1])})`,
            }}
          >
            {p.w.toUpperCase()}
          </span>
        );
      })}
    </div>
  );
};

// ---------- cámara con zoom de golpe ----------
export type Toma = {desde: number; zoom: number; cx: number; cy: number; golpe?: boolean};

/** devuelve el transform CSS de la cámara para el tiempo t según la lista de tomas */
export const camara = (t: number, tomas: Toma[]) => {
  let i = 0;
  for (let k = 0; k < tomas.length; k++) if (t >= tomas[k].desde) i = k;
  const a = tomas[i];
  const prev = tomas[i - 1];
  let zoom = a.zoom;
  let cx = a.cx;
  let cy = a.cy;
  if (a.golpe && prev) {
    const k = clamp01((t - a.desde) / 0.18);
    const e = Easing.out(Easing.back(2.2))(k);
    zoom = prev.zoom + (a.zoom - prev.zoom) * e;
    cx = prev.cx + (a.cx - prev.cx) * Math.min(1, e);
    cy = prev.cy + (a.cy - prev.cy) * Math.min(1, e);
  } else {
    zoom = a.zoom * (1 + 0.012 * (t - a.desde));
  }
  return `translate(${540 - cx * zoom}px, ${960 - cy * zoom}px) scale(${zoom})`;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Aparece con rebote (para objetos y carteles) */
export const usePop = (desde: number, damping = 9) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - Math.round(desde * fps), fps, config: {damping, stiffness: 220}});
};

/** Cartel plano con borde negro grueso */
export const Cartel: React.FC<{x: number; y: number; desde: number; children: React.ReactNode; fondo?: string; color?: string; tam?: number; giro?: number; hasta?: number}> = ({x, y, desde, children, fondo = BLANCO, color = NEGRO, tam = 64, giro = 0, hasta = Infinity}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const p = usePop(desde);
  if (t < desde || t > hasta) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${p}) rotate(${giro}deg)`, background: fondo, color, border: `${TRAZO}px solid ${NEGRO}`, borderRadius: 26, padding: '10px 30px', fontFamily: FUENTE, fontWeight: 900, fontSize: tam, whiteSpace: 'nowrap', boxShadow: `0 8px 0 ${NEGRO}`}}>
      {children}
    </div>
  );
};
