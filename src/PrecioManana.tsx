import React from 'react';
import {AbsoluteFill, Audio, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import T from './precio-tiempos.json';
import PALABRAS from './precio-palabras.json';
import {BLANCO, camara, Cartel, FUENTE, Muneco, NEGRO, Palabra, Subtitulos, Toma, TRAZO} from './fabula/Kit';

/*
 * "El precio del mañana" (In Time, 2011) en estilo "Fábula": 2D plano tipo muñequito,
 * cortes cada 1,5-3 s, zooms de golpe y subtítulos palabra por palabra.
 * Tiempos en src/precio-tiempos.json; palabras en src/precio-palabras.json (scripts/palabras.py).
 * Solo la premisa: sin finales ni spoilers. Personajes y escenarios propios.
 */

export const PRECIO_FPS = 30;
export const PRECIO_DURACION = Math.round(T.dur * PRECIO_FPS);

const VERDE = '#27c46b';
const ROJO = '#e63b2e';
const MOSTAZA = '#e5ac32';
const SUELO = 1300;

type Escena =
  | 'brazo' | 'cara' | 'reglas' | 'crece' | 'cumple' | 'anios' | 'reloj' | 'cae' | 'negro'
  | 'trabajo' | 'cafe' | 'colectivo' | 'division' | 'ricos' | 'ricos2' | 'pobres' | 'pobres2'
  | 'precios' | 'pocos' | 'pocosRico' | 'pocosPobre' | 'hoy' | 'brazoHoy' | 'titulo' | 'pregunta';

type Plano = Toma & {esc: Escena};
const P = (desde: number, esc: Escena, zoom = 1, cx = 540, cy = 960, golpe = false): Plano => ({desde, esc, zoom, cx, cy, golpe});

const PLANOS: Plano[] = [
  P(0, 'brazo', 1.0),
  P(1.9, 'cara', 1.0, 540, 900),
  P(2.7, 'cara', 1.55, 560, 830, true),
  P(T.reloj, 'brazo', 1.35, 540, 1040),
  P(T.reloj + 1.7, 'cara', 1.6, 560, 830),
  P(T.reglas, 'reglas'),
  P(T.r1, 'crece'),
  P(T.r1 + 2.3, 'cumple'),
  P(T.para, 'anios'),
  P(T.para + 1.2, 'anios', 1.25, 560, 860, true),
  P(T.r2, 'reloj', 1.0),
  P(T.unAnio, 'reloj', 1.35, 540, 1040, true),
  P(T.cero - 0.8, 'cae', 1.0),
  P(T.cero + 0.3, 'cae', 1.5, 560, 1080, true),
  P(T.cero + 1.3, 'negro'),
  P(T.r3, 'trabajo'),
  P(T.paga, 'trabajo', 1.4, 600, 900, true),
  P(T.cafe, 'cafe'),
  P(T.colectivo, 'colectivo'),
  P(T.colectivo + 1.3, 'colectivo', 1.5, 420, 860, true),
  P(T.divide, 'division'),
  P(T.ricos, 'ricos'),
  P(T.ricos + 3.0, 'ricos2'),
  P(T.pobres, 'pobres'),
  P(T.pobres + 3.0, 'pobres2'),
  P(T.suben, 'precios'),
  P(T.suben + 3.2, 'precios', 1.5, 330, 860, true),
  P(T.pocos, 'pocos'),
  P(T.pocos + 2.8, 'pocosRico'),
  P(T.pocos + 4.4, 'pocosPobre'),
  P(T.leccion, 'hoy'),
  P(T.leccion + 3.0, 'hoy', 1.4, 420, 860, true),
  P(T.noVes, 'brazoHoy', 1.0),
  P(T.noVes + 2.0, 'brazoHoy', 1.3, 540, 1040, true),
  P(T.titulo, 'titulo'),
  P(T.pregunta, 'pregunta'),
];

// ---------- piezas ----------
const fmt = (seg: number) => {
  const s = Math.max(0, Math.floor(seg));
  const d = Math.floor(s / 86400);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d}d ${p(Math.floor((s % 86400) / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
};

const Digitos: React.FC<{txt: string; x: number; y: number; tam?: number; rojo?: boolean; giro?: number; fantasma?: boolean}> = ({txt, x, y, tam = 70, rojo, giro = 0, fantasma}) => {
  const frame = useCurrentFrame();
  const c = rojo ? ROJO : VERDE;
  return (
    <div
      style={{
        position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${giro}deg)`, whiteSpace: 'nowrap',
        fontFamily: '"JetBrains Mono", monospace', fontWeight: 800, fontSize: tam, letterSpacing: 2,
        color: fantasma ? 'transparent' : c, WebkitTextStroke: fantasma ? `3px ${NEGRO}` : undefined,
        textShadow: fantasma ? undefined : `0 0 ${14 + 6 * Math.sin(frame / 4)}px ${c}`, opacity: fantasma ? 0.45 : 1,
      }}
    >
      {txt}
    </div>
  );
};

/** etiqueta de reloj chiquita que flota junto a un personaje */
const Chapita: React.FC<{x: number; y: number; txt: string; rojo?: boolean; oro?: boolean}> = ({x, y, txt, rojo, oro}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', background: NEGRO, borderRadius: 14, padding: '4px 14px', fontFamily: '"JetBrains Mono", monospace', fontWeight: 800, fontSize: 34, whiteSpace: 'nowrap', color: oro ? '#ffd23f' : rojo ? ROJO : VERDE, boxShadow: `0 0 14px ${oro ? '#ffd23f' : rojo ? ROJO : VERDE}`}}>
    {txt}
  </div>
);

/** texto que sale flotando ("+8 h", "-4 min") */
const Flota: React.FC<{x: number; y: number; desde: number; txt: string; color: string}> = ({x, y, desde, txt, color}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const d = frame / fps - desde;
  if (d < 0 || d > 1.6) return null;
  const p = spring({frame: frame - Math.round(desde * fps), fps, config: {damping: 8, stiffness: 240}});
  return (
    <div style={{position: 'absolute', left: x, top: y - d * 90, transform: `translate(-50%, -50%) scale(${p})`, opacity: d > 1.2 ? (1.6 - d) / 0.4 : 1, fontFamily: FUENTE, fontWeight: 900, fontSize: 92, color, WebkitTextStroke: `12px ${NEGRO}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>
      {txt}
    </div>
  );
};

const Brazo: React.FC<{manga?: string}> = ({manga = MOSTAZA}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
    <path d="M-40 860 L230 880 L250 1250 L-40 1260 Z" fill={manga} stroke={NEGRO} strokeWidth={TRAZO + 2} strokeLinejoin="round" />
    <path d="M140 885 L150 1250" stroke={NEGRO} strokeWidth={5} opacity={0.4} />
    <path d="M230 900 C450 885 650 900 840 935 C900 900 980 900 1120 910 L1120 1150 C990 1160 900 1150 840 1125 C650 1180 450 1225 240 1230 Z" fill={BLANCO} stroke={NEGRO} strokeWidth={TRAZO + 2} strokeLinejoin="round" />
    <path d="M860 950 q-12 80 4 160" stroke={NEGRO} strokeWidth={5} fill="none" opacity={0.35} />
  </svg>
);

// ---------- fondos ----------
const Cielo: React.FC<{color?: string}> = ({color = '#9fd3e6'}) => <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 1900, background: color}} />;
const Suelo: React.FC<{color?: string; y?: number}> = ({color = '#c9c3b8', y = SUELO}) => (
  <div style={{position: 'absolute', left: -600, top: y, width: 2280, height: 1400, background: color, borderTop: `${TRAZO}px solid ${NEGRO}`}} />
);
const Edificios: React.FC<{colores?: string[]; y?: number}> = ({colores = ['#f1a47e', '#e5c07b', '#a3c4bc', '#c9a0dc', '#f1a47e'], y = SUELO}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    {colores.map((c, k) => {
      const h = 420 + ((k * 137) % 260);
      const x = -60 + k * 250;
      return (
        <g key={k}>
          <rect x={x} y={y - h} width={230} height={h} fill={c} stroke={NEGRO} strokeWidth={TRAZO} />
          {Array.from({length: Math.floor(h / 110)}).map((_, r) =>
            [0, 1].map((cc) => <rect key={`${r}${cc}`} x={x + 36 + cc * 96} y={y - h + 40 + r * 110} width={62} height={70} rx={8} fill="#fff4d6" stroke={NEGRO} strokeWidth={5} />),
          )}
        </g>
      );
    })}
  </svg>
);
const Pared: React.FC<{color: string; piso: string}> = ({color, piso}) => (
  <>
    <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 1900, background: color}} />
    <Suelo color={piso} />
  </>
);

// ---------- escenas ----------
const EscenaBrazo: React.FC<{t: number}> = ({t}) => {
  let seg = 364 * 86400 + 23 * 3600 + 59 * 60 + 59 - t;
  const luz = interpolate(t, [0.6, 1.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (t > T.reloj) seg = 364 * 86400 + 23 * 3600 + 59 * 60 + 59 - t;
  return (
    <>
      <Pared color="#f3e6cf" piso="#e2d2b5" />
      <Brazo />
      <div style={{opacity: luz}}>
        <Digitos txt={fmt(seg)} x={540} y={1060} tam={74} giro={2} />
      </div>
    </>
  );
};

const EscenaCara: React.FC<{t: number}> = ({t}) => (
  <>
    <Pared color="#f3e6cf" piso="#e2d2b5" />
    <Muneco x={560} y={SUELO} escala={1.5} pose="mirabrazo" emocion={t < T.reloj ? 'sorpresa' : 'miedo'} mira={0.6} />
    <Chapita x={700} y={SUELO - 410} txt={fmt(364 * 86400 + 86399 - t)} />
  </>
);

const EscenaReglas: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <>
      <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 3200, background: '#2b2d42'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 620, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 170, color: BLANCO, WebkitTextStroke: `14px ${NEGRO}`, paintOrder: 'stroke fill', transform: `scale(${spring({frame: frame - Math.round(T.reglas * fps), fps, config: {damping: 8, stiffness: 220}})})`}}>
        3 REGLAS
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', gap: 60}}>
        {[1, 2, 3].map((n, k) => {
          const p = spring({frame: frame - Math.round((T.reglas + 0.4 + k * 0.25) * fps), fps, config: {damping: 8, stiffness: 240}});
          return (
            <div key={n} style={{width: 150, height: 150, borderRadius: 150, background: [MOSTAZA, VERDE, ROJO][k], border: `${TRAZO + 2}px solid ${NEGRO}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 90, color: BLANCO, WebkitTextStroke: `8px ${NEGRO}`, paintOrder: 'stroke fill', transform: `scale(${p})`}}>
              {n}
            </div>
          );
        })}
      </div>
    </>
  );
};

const EscenaCrece: React.FC<{t: number}> = ({t}) => {
  const k = interpolate(t, [T.r1 + 0.2, T.r1 + 2.1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const edad = Math.round(5 + k * 20);
  return (
    <>
      <Cielo />
      <Edificios />
      <Suelo />
      <Muneco x={540} y={SUELO + 40} escala={0.55 + k * 0.75} estirar={1 + 0.06 * Math.sin(t * 20) * (k < 1 ? 1 : 0)} emocion="feliz" />
      <Cartel x={540} y={520} desde={T.r1 + 0.1} tam={96} fondo={edad === 25 ? '#ffd23f' : BLANCO}>{edad} años</Cartel>
    </>
  );
};

const EscenaCumple: React.FC<{t: number}> = ({t}) => (
  <>
    <Pared color="#ffd9e2" piso="#e8b9c6" />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      {[[120, 380, '#e5ac32'], [300, 300, '#27c46b'], [820, 360, '#4f86c6'], [960, 290, '#e63b2e']].map(([x, y, c], k) => (
        <g key={k}>
          <path d={`M${x} ${Number(y) + 70} L${x} ${Number(y) + 200}`} stroke={NEGRO} strokeWidth={4} />
          <ellipse cx={x} cy={y} rx={52} ry={66} fill={String(c)} stroke={NEGRO} strokeWidth={TRAZO} />
        </g>
      ))}
      <rect x={640} y={SUELO - 160} width={260} height={160} rx={16} fill="#fff4d6" stroke={NEGRO} strokeWidth={TRAZO} />
      <path d={`M640 ${SUELO - 110} q32 30 65 0 t65 0 t65 0 t65 0`} fill="none" stroke="#e63b2e" strokeWidth={10} />
      <text x={770} y={SUELO - 190} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={110} fill="#ffd23f" stroke={NEGRO} strokeWidth={8} paintOrder="stroke">25</text>
    </svg>
    <Muneco x={400} y={SUELO + 30} escala={1.3} emocion="feliz" pose="brazosArriba" estirar={1 + 0.05 * Math.sin(t * 14)} />
  </>
);

const EscenaAnios: React.FC<{t: number}> = ({t}) => {
  const k = Math.min(3, Math.floor(Math.max(0, t - T.para) / 0.7));
  const anio = ['2040', '2070', '2110', '2160'][k];
  return (
    <>
      <Cielo color="#bfe3ef" />
      <Edificios colores={['#a3c4bc', '#f1a47e', '#e5c07b', '#a3c4bc', '#c9a0dc']} />
      <Suelo />
      <Muneco x={330} y={SUELO + 30} escala={1.15} emocion="relajado" ropa={MOSTAZA} />
      <Muneco x={760} y={SUELO + 30} escala={1.15 - k * 0.04} ropa="#4f86c6" pelo={k >= 1 ? 'canoso' : 'corto'} colorPelo="#2b2d42" baston={k >= 2} emocion={k >= 2 ? 'cansado' : 'neutral'} sentido={-1} />
      <Cartel x={540} y={480} desde={T.para} tam={92} fondo="#ffd23f">AÑO {anio}</Cartel>
      <Cartel x={330} y={640} desde={T.para + 0.6} tam={52} giro={-4}>sigue con 25</Cartel>
    </>
  );
};

const EscenaReloj: React.FC<{t: number}> = ({t}) => {
  const seg = t < T.unAnio ? 0 : 365 * 86400 - (t - T.unAnio) * 1;
  const luz = t < T.unAnio ? 0 : 1;
  return (
    <>
      <Pared color="#ffd9e2" piso="#e8b9c6" />
      <Brazo />
      <div style={{opacity: luz}}>
        <Digitos txt={fmt(seg)} x={540} y={1060} tam={74} giro={2} />
      </div>
      {t >= T.unAnio && <Flota x={540} y={880} desde={T.unAnio} txt="+1 AÑO" color={VERDE} />}
    </>
  );
};

const EscenaCae: React.FC<{t: number}> = ({t}) => {
  const k = interpolate(t, [T.cero - 0.8, T.cero], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const seg = (1 - k) * 365 * 86400;
  const caida = interpolate(t, [T.cero + 0.15, T.cero + 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const muerto = t >= T.cero;
  return (
    <>
      <Cielo color="#bfe3ef" />
      <Edificios />
      <Suelo />
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `rotate(${-88 * caida}deg)`, transformOrigin: `560px ${SUELO}px`}}>
        <Muneco x={560} y={SUELO + 20} escala={1.35} pose={muerto ? 'cae' : 'mirabrazo'} emocion={muerto ? 'muerto' : 'miedo'} />
      </div>
      <Chapita x={muerto ? 700 : 720} y={muerto ? SUELO - 60 : SUELO - 380} txt={fmt(seg)} rojo={muerto} />
    </>
  );
};

const EscenaNegro: React.FC = () => (
  <>
    <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 3200, background: '#111'}} />
    <Digitos txt="0d 00:00:00" x={540} y={880} tam={100} rojo />
  </>
);

const EscenaTrabajo: React.FC<{t: number}> = ({t}) => (
  <>
    <Pared color="#d8e2e6" piso="#aab8c2" />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <rect x={80} y={430} width={300} height={200} rx={14} fill={BLANCO} stroke={NEGRO} strokeWidth={TRAZO} />
      <path d="M110 590 L170 520 L230 560 L330 470" fill="none" stroke={VERDE} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={620} y={SUELO - 300} width={120} height={300} rx={10} fill="#5b8c67" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={640} y={SUELO - 270} width={80} height={60} rx={8} fill="#1b1b1b" />
      <text x={680} y={SUELO - 228} textAnchor="middle" fontFamily="JetBrains Mono" fontWeight={800} fontSize={30} fill={VERDE}>PAGO</text>
    </svg>
    <Muneco x={330} y={SUELO + 20} escala={1.2} pose={t >= T.paga ? 'paga' : 'parado'} emocion={t >= T.paga + 0.4 ? 'feliz' : 'cansado'} ropa={MOSTAZA} />
    <Muneco x={880} y={SUELO + 20} escala={1.2} sentido={-1} ropa="#2b2d42" pelo="pelado" corbata={ROJO} emocion="enojo" hablando={t < T.paga} />
    <Chapita x={380} y={SUELO - 110} txt={t >= T.paga + 0.4 ? '8h 22m' : '0h 22m'} />
    <Flota x={600} y={760} desde={T.paga + 0.3} txt="+8 HORAS" color={VERDE} />
  </>
);

const EscenaCafe: React.FC<{t: number}> = ({t}) => (
  <>
    <Pared color="#f3d9b1" piso="#c99a6b" />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <rect x={560} y={360} width={420} height={260} rx={14} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO} />
      <text x={770} y={440} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={52} fill={BLANCO}>MENÚ</text>
      <text x={600} y={520} fontFamily="Montserrat" fontWeight={800} fontSize={44} fill={BLANCO}>Café</text>
      <text x={940} y={520} textAnchor="end" fontFamily="JetBrains Mono" fontWeight={800} fontSize={44} fill={VERDE}>4 min</text>
      <text x={600} y={585} fontFamily="Montserrat" fontWeight={800} fontSize={44} fill={BLANCO}>Medialuna</text>
      <text x={940} y={585} textAnchor="end" fontFamily="JetBrains Mono" fontWeight={800} fontSize={44} fill={VERDE}>6 min</text>
      <rect x={520} y={SUELO - 230} width={620} height={230} fill="#8b5e3c" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={760} y={SUELO - 400} width={140} height={170} rx={12} fill="#aab8c2" stroke={NEGRO} strokeWidth={TRAZO} />
      <path d={`M600 ${SUELO - 230} h60 l-8 -60 h-44 z`} fill={BLANCO} stroke={NEGRO} strokeWidth={5} />
    </svg>
    <Muneco x={300} y={SUELO + 20} escala={1.2} pose={t >= T.cafe + 0.8 ? 'paga' : 'parado'} emocion="neutral" ropa={MOSTAZA} />
    <Muneco x={980} y={SUELO - 150} escala={1.0} sentido={-1} ropa="#5b8c67" pelo="rulos" colorPelo="#2b2d42" emocion="feliz" hablando={t < T.cafe + 0.8} />
    <Flota x={520} y={760} desde={T.cafe + 1.0} txt="-4 MIN" color={ROJO} />
  </>
);

const EscenaColectivo: React.FC<{t: number}> = ({t}) => (
  <>
    <Cielo />
    <Edificios colores={['#e5c07b', '#a3c4bc', '#f1a47e', '#c9a0dc', '#e5c07b']} />
    <Suelo />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
      <rect x={520} y={SUELO - 560} width={760} height={500} rx={40} fill="#4f86c6" stroke={NEGRO} strokeWidth={TRAZO} />
      {[0, 1, 2].map((k) => <rect key={k} x={700 + k * 170} y={SUELO - 500} width={130} height={140} rx={14} fill="#dff2fb" stroke={NEGRO} strokeWidth={5} />)}
      <rect x={560} y={SUELO - 500} width={110} height={420} rx={10} fill="#2b2d42" stroke={NEGRO} strokeWidth={5} />
      <circle cx={700} cy={SUELO - 50} r={60} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO} />
      <circle cx={1060} cy={SUELO - 50} r={60} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO} />
    </svg>
    <Cartel x={800} y={SUELO - 680} desde={T.colectivo} tam={56} fondo="#ffd23f">PASAJE: 2 HORAS</Cartel>
    <Muneco x={360} y={SUELO + 20} escala={1.25} pose="parado" emocion={t >= T.colectivo + 1.3 ? 'sorpresa' : 'neutral'} ropa={MOSTAZA} />
    <Flota x={420} y={600} desde={T.colectivo + 1.4} txt="-2 HORAS" color={ROJO} />
  </>
);

const Rico: React.FC<{t: number; zoom?: boolean}> = ({t}) => (
  <>
    <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 1500, background: '#ffe3b3'}} />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <circle cx={880} cy={260} r={90} fill="#ffd23f" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={60} y={420} width={520} height={460} fill={BLANCO} stroke={NEGRO} strokeWidth={TRAZO} />
      <path d="M30 430 L320 270 L610 430 Z" fill="#c84c32" stroke={NEGRO} strokeWidth={TRAZO} strokeLinejoin="round" />
      {[0, 1, 2].map((k) => <rect key={k} x={100 + k * 160} y={500} width={110} height={130} rx={8} fill="#bfe3ef" stroke={NEGRO} strokeWidth={5} />)}
      <rect x={-600} y={880} width={2280} height={20} fill={NEGRO} />
      <rect x={620} y={720} width={420} height={140} rx={30} fill="#7fd1e0" stroke={NEGRO} strokeWidth={TRAZO} />
      <path d={`M650 780 q30 ${-10 + 8 * Math.sin(t * 3)} 60 0 t60 0 t60 0 t60 0 t60 0`} fill="none" stroke={BLANCO} strokeWidth={6} />
      <path d="M980 880 L960 560" stroke="#7a4b2a" strokeWidth={22} strokeLinecap="round" />
      {[-60, -20, 20, 60].map((a, k) => <path key={k} d="M960 560 q60 -40 130 10" fill="none" stroke="#2fa36b" strokeWidth={22} strokeLinecap="round" transform={`rotate(${a * 2 + 180 * (k % 2)} 960 560)`} />)}
    </svg>
  </>
);
const Pobre: React.FC<{t: number}> = ({t}) => (
  <>
    <div style={{position: 'absolute', left: -600, top: 900, width: 2280, height: 1700, background: '#b9bcc0'}} />
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <rect x={60} y={1000} width={300} height={300} fill="#8d9196" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={400} y={1060} width={260} height={240} fill="#7b8085" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={700} y={940} width={330} height={360} fill="#6b7075" stroke={NEGRO} strokeWidth={TRAZO} />
      <rect x={900} y={820} width={60} height={120} fill="#55595e" stroke={NEGRO} strokeWidth={TRAZO} />
      {[0, 1, 2].map((k) => {
        const u = (t * 0.35 + k / 3) % 1;
        return <circle key={k} cx={930 + Math.sin(u * 5 + k) * 20} cy={800 - u * 220} r={26 + u * 30} fill="#d0d2d4" stroke={NEGRO} strokeWidth={4} opacity={1 - u} />;
      })}
      <rect x={-600} y={1300} width={2280} height={600} fill="#9a9da1" stroke={NEGRO} strokeWidth={TRAZO} />
    </svg>
  </>
);

const EscenaDivision: React.FC<{t: number; modo: 'todo' | 'pocos'}> = ({t, modo}) => {
  const kPocos = modo === 'pocos' ? interpolate(t, [T.pocos + 0.8, T.pocos + 2.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, transform: 'translateY(-120px)'}}>
        <Rico t={t} />
      </div>
      <Pobre t={t} />
      <div style={{position: 'absolute', left: -600, top: 760, width: 2280, height: 140, background: '#5e6166', borderTop: `${TRAZO}px solid ${NEGRO}`, borderBottom: `${TRAZO}px solid ${NEGRO}`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 52, color: BLANCO}}>↑ SIGLOS   ·   HORAS ↓</div>
      {[220, 540, 860].map((x, k) => (
        <React.Fragment key={x}>
          <Muneco x={x} y={760} escala={0.62} ropa={BLANCO} anteojos emocion="relajado" sentido={k === 2 ? -1 : 1} />
          {modo === 'pocos' && <Chapita x={x} y={420} txt={['312 años', '1.000.000 años', '87 años'][k]} oro />}
        </React.Fragment>
      ))}
      {[90, 260, 430, 600, 770, 940].map((x, k) => {
        const cae = modo === 'pocos' && k % 2 === 0;
        return (
          <React.Fragment key={x}>
            <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: cae ? `rotate(${-80 * kPocos}deg)` : undefined, transformOrigin: `${x}px 1300px`}}>
              <Muneco x={x} y={1300} escala={0.55} ropa={['#8d99ae', '#a3a3a3', '#7a8b99'][k % 3]} emocion={cae && kPocos > 0.5 ? 'muerto' : 'cansado'} gris={cae ? kPocos : 0} pose={modo === 'todo' ? 'parado' : cae ? 'cae' : 'parado'} />
            </div>
            {modo === 'pocos' && <Chapita x={x} y={1000} txt={cae && kPocos > 0.3 ? '0h 00m' : ['22h 10m', '6h 40m', '41m'][k % 3]} rojo={cae && kPocos > 0.3} />}
          </React.Fragment>
        );
      })}
    </>
  );
};

const EscenaRicos: React.FC<{t: number; dos?: boolean}> = ({t, dos}) => (
  <>
    <Rico t={t} />
    <div style={{position: 'absolute', left: -600, top: 880, width: 2280, height: 1500, background: '#f6d98f', borderTop: `${TRAZO}px solid ${NEGRO}`}} />
    {!dos ? (
      <>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          <path d="M250 900 L330 1060" stroke={NEGRO} strokeWidth={TRAZO + 2} strokeLinecap="round" />
          <path d="M240 880 L330 1060 L760 1060 L760 1100 L320 1100 L220 900 Z" fill="#c84c32" stroke={NEGRO} strokeWidth={TRAZO} strokeLinejoin="round" />
          <path d="M340 1100 L330 1240 M740 1100 L750 1240" stroke={NEGRO} strokeWidth={TRAZO + 2} strokeLinecap="round" />
        </svg>
        <Muneco x={430} y={1195} escala={1.3} ropa={BLANCO} anteojos pose="sentado" emocion="relajado" />
        <Chapita x={460} y={440} txt="1.000.000 años" oro />
      </>
    ) : (
      <>
        <Muneco x={380} y={1240} escala={1.15} ropa={BLANCO} anteojos pose="camina" ritmo={0.35} emocion="feliz" hablando />
        <Muneco x={700} y={1240} escala={1.15} ropa="#c9a0dc" pelo="largo" colorPelo="#e5ac32" pose="camina" ritmo={0.35} emocion="relajado" />
        <Chapita x={380} y={720} txt="312 años" oro />
        <Chapita x={700} y={720} txt="540 años" oro />
      </>
    )}
  </>
);

const EscenaPobres: React.FC<{t: number; dos?: boolean}> = ({t, dos}) => {
  const queda = 86400 - 50 - (t - T.pobres) * 47;
  return (
    <>
      <Cielo color="#c7ccd1" />
      <Edificios colores={['#8d9196', '#7b8085', '#9a9da1', '#6b7075', '#8d9196']} />
      <Suelo color="#9a9da1" />
      {!dos ? (
        <>
          <Muneco x={540} y={SUELO + 20} escala={1.3} ropa={MOSTAZA} pose="corre" emocion="miedo" />
          <Chapita x={540} y={SUELO - 640} txt={`${Math.floor(queda / 3600)}h ${String(Math.floor((queda % 3600) / 60)).padStart(2, '0')}m ${String(Math.floor(queda % 60)).padStart(2, '0')}s`} />
        </>
      ) : (
        [150, 400, 650, 900].map((x, k) => (
          <React.Fragment key={x}>
            <Muneco x={x + ((t * 120) % 60)} y={SUELO + 20} escala={0.85} ropa={k === 1 ? MOSTAZA : ['#8d99ae', '#a3a3a3', '#7a8b99', '#8d99ae'][k]} pose="corre" ritmo={0.9 + k * 0.07} emocion="cansado" />
            <Chapita x={x + ((t * 120) % 60)} y={SUELO - 470} txt={['5h 12m', '23h 59m', '47m', '2h 03m'][k]} />
          </React.Fragment>
        ))
      )}
    </>
  );
};

const EscenaPrecios: React.FC<{t: number}> = ({t}) => {
  const k = Math.min(3, Math.floor(Math.max(0, t - T.suben - 0.6) / 0.8));
  const precios = ['4 min', '5 min', '7 min', '10 min'];
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <>
      <Cielo color="#c7ccd1" />
      <Suelo color="#9a9da1" />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <rect x={150} y={360} width={780} height={560} rx={24} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO + 2} />
        <rect x={520} y={920} width={40} height={380} fill="#5e6166" stroke={NEGRO} strokeWidth={TRAZO} />
      </svg>
      <div style={{position: 'absolute', left: 150, top: 380, width: 780, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 70, color: BLANCO}}>CAFÉ</div>
      <div style={{position: 'absolute', left: 150, top: 480, width: 780, textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', fontWeight: 800, fontSize: 40, color: '#8d99ae'}}>
        {precios.slice(0, k).map((p) => (
          <span key={p} style={{textDecoration: `line-through ${ROJO} 6px`, marginRight: 22}}>{p}</span>
        ))}
      </div>
      <div style={{position: 'absolute', left: 150, top: 560, width: 780, textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', fontWeight: 800, fontSize: 150, color: k ? ROJO : VERDE, transform: `scale(${k ? spring({frame: frame - Math.round((T.suben + 0.6 + k * 0.8) * fps), fps, config: {damping: 7, stiffness: 260}}) : 1})`}}>
        {precios[k]}
      </div>
      <Muneco x={300} y={SUELO + 20} escala={1.2} ropa={MOSTAZA} emocion={k >= 2 ? 'enojo' : 'sorpresa'} pose={k >= 2 ? 'jarra' : 'parado'} />
    </>
  );
};

const EscenaHoy: React.FC<{t: number}> = ({t}) => {
  const items = [
    {txt: 'zapatillas', h: '9 horas'},
    {txt: 'celular', h: '3 semanas'},
    {txt: 'delivery', h: '1 hora'},
  ];
  return (
    <>
      <Pared color="#e8f1ee" piso="#b7c9c3" />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <rect x={560} y={SUELO - 260} width={420} height={200} rx={16} fill="#c9d6df" stroke={NEGRO} strokeWidth={TRAZO} />
        <circle cx={620} cy={SUELO - 30} r={34} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO} />
        <circle cx={920} cy={SUELO - 30} r={34} fill="#2b2d42" stroke={NEGRO} strokeWidth={TRAZO} />
        <path d={`M560 ${SUELO - 260} l-60 -90 h-60`} stroke={NEGRO} strokeWidth={TRAZO + 2} fill="none" strokeLinecap="round" />
      </svg>
      <Muneco x={330} y={SUELO + 20} escala={1.2} ropa="#4f86c6" pelo="corto" emocion={t > T.leccion + 3 ? 'sorpresa' : 'neutral'} pose="paga" />
      {items.map((it, k) => (
        <Cartel key={it.txt} x={770} y={520 + k * 150} desde={T.leccion + 0.6 + k * 0.6} tam={48} giro={k % 2 ? 3 : -3}>
          {it.txt} = <span style={{color: ROJO}}>{it.h}</span>
        </Cartel>
      ))}
    </>
  );
};

const EscenaBrazoHoy: React.FC<{t: number}> = ({t}) => (
  <>
    <Pared color="#e8f1ee" piso="#b7c9c3" />
    <Brazo manga="#4f86c6" />
    <div style={{opacity: interpolate(t, [T.noVes + 0.4, T.noVes + 1.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
      <Digitos txt="??d ??:??:??" x={540} y={1060} tam={74} giro={2} fantasma />
    </div>
  </>
);

const EscenaTitulo: React.FC<{t: number}> = ({t}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - Math.round(T.titulo * fps), fps, config: {damping: 9, stiffness: 160}});
  const ang = t * 120;
  return (
    <>
      <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 3200, background: MOSTAZA}} />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <g transform={`translate(540 520) scale(${p})`}>
          <circle r={170} fill={BLANCO} stroke={NEGRO} strokeWidth={TRAZO + 4} />
          {Array.from({length: 12}).map((_, k) => <rect key={k} x={-5} y={-150} width={10} height={26} fill={NEGRO} transform={`rotate(${k * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-110} stroke={NEGRO} strokeWidth={12} strokeLinecap="round" transform={`rotate(${ang})`} />
          <line x1={0} y1={0} x2={0} y2={-70} stroke={ROJO} strokeWidth={12} strokeLinecap="round" transform={`rotate(${ang / 12})`} />
          <circle r={14} fill={NEGRO} />
        </g>
      </svg>
      <div style={{position: 'absolute', left: 40, right: 40, top: 760, textAlign: 'center', fontFamily: FUENTE, color: BLANCO, transform: `scale(${p})`}}>
        <div style={{fontWeight: 800, fontSize: 56, WebkitTextStroke: `10px ${NEGRO}`, paintOrder: 'stroke fill'}}>ESTO ES</div>
        <div style={{fontWeight: 900, fontSize: 120, lineHeight: 1.0, WebkitTextStroke: `16px ${NEGRO}`, paintOrder: 'stroke fill', marginTop: 10}}>EL PRECIO DEL MAÑANA</div>
        <div style={{fontWeight: 800, fontSize: 48, marginTop: 18, color: NEGRO}}>In Time · 2011</div>
      </div>
    </>
  );
};

const EscenaPregunta: React.FC<{t: number}> = ({t}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <>
      <div style={{position: 'absolute', left: -600, top: -600, width: 2280, height: 3200, background: '#2b2d42'}} />
      <div style={{position: 'absolute', left: 60, right: 60, top: 300, textAlign: 'center', fontFamily: FUENTE, fontWeight: 900, fontSize: 76, lineHeight: 1.1, color: BLANCO}}>
        ¿Cambiarías <span style={{color: VERDE}}>1 año de tu vida</span> por <span style={{color: '#ffd23f'}}>US$ 1.000.000</span>?
      </div>
      <Muneco x={540} y={1080} escala={1.1} ropa={MOSTAZA} emocion={Math.floor(t * 1.2) % 2 ? 'sorpresa' : 'neutral'} pose="mirabrazo" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1110, display: 'flex', justifyContent: 'center', gap: 60}}>
        {['SÍ', 'NO'].map((x, k) => {
          const p = spring({frame: frame - Math.round((T.pregunta + 1.2 + k * 0.25) * fps), fps, config: {damping: 8, stiffness: 240}});
          return (
            <div key={x} style={{width: 300, padding: '18px 0', textAlign: 'center', background: k ? ROJO : VERDE, border: `${TRAZO + 2}px solid ${NEGRO}`, borderRadius: 34, boxShadow: `0 10px 0 ${NEGRO}`, fontFamily: FUENTE, fontWeight: 900, fontSize: 96, color: BLANCO, WebkitTextStroke: `8px ${NEGRO}`, paintOrder: 'stroke fill', transform: `scale(${p * (1 + 0.04 * Math.sin(t * 5 + k * 2))})`}}>
              {x}
            </div>
          );
        })}
      </div>
    </>
  );
};

const dibujar = (esc: Escena, t: number) => {
  switch (esc) {
    case 'brazo': return <EscenaBrazo t={t} />;
    case 'cara': return <EscenaCara t={t} />;
    case 'reglas': return <EscenaReglas />;
    case 'crece': return <EscenaCrece t={t} />;
    case 'cumple': return <EscenaCumple t={t} />;
    case 'anios': return <EscenaAnios t={t} />;
    case 'reloj': return <EscenaReloj t={t} />;
    case 'cae': return <EscenaCae t={t} />;
    case 'negro': return <EscenaNegro />;
    case 'trabajo': return <EscenaTrabajo t={t} />;
    case 'cafe': return <EscenaCafe t={t} />;
    case 'colectivo': return <EscenaColectivo t={t} />;
    case 'division': return <EscenaDivision t={t} modo="todo" />;
    case 'ricos': return <EscenaRicos t={t} />;
    case 'ricos2': return <EscenaRicos t={t} dos />;
    case 'pobres': return <EscenaPobres t={t} />;
    case 'pobres2': return <EscenaPobres t={t} dos />;
    case 'precios': return <EscenaPrecios t={t} />;
    case 'pocos': return <EscenaDivision t={t} modo="pocos" />;
    case 'pocosRico': return <EscenaRicos t={t} />;
    case 'pocosPobre': return <EscenaDivision t={t} modo="pocos" />;
    case 'hoy': return <EscenaHoy t={t} />;
    case 'brazoHoy': return <EscenaBrazoHoy t={t} />;
    case 'titulo': return <EscenaTitulo t={t} />;
    case 'pregunta': return <EscenaPregunta t={t} />;
  }
};

export const PrecioManana: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  for (let k = 0; k < PLANOS.length; k++) if (t >= PLANOS[k].desde) i = k;
  const plano = PLANOS[i];
  // en el plano "pocosPobre" la cámara va a uno de los que caen
  const tomas: Toma[] = PLANOS.map((p) => (p.esc === 'pocosPobre' ? {...p, zoom: 1.6, cx: 430, cy: 1150} : p));
  // pequeño temblor en el momento del cero
  const temblor = t >= T.cero && t < T.cero + 0.35 ? (random(`tb${frame}`) - 0.5) * 30 : 0;
  // destello blanco en cada corte de escena
  const corte = PLANOS.find((p, k) => k > 0 && p.esc !== PLANOS[k - 1].esc && t >= p.desde && t < p.desde + 0.1);
  return (
    <AbsoluteFill style={{background: '#f3e6cf', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: `translateX(${temblor}px) ${camara(t, tomas)}`}}>
        {dibujar(plano.esc, t)}
      </div>
      {corte && <AbsoluteFill style={{background: BLANCO, opacity: 0.35}} />}
      <Subtitulos palabras={PALABRAS as Palabra[]} ocultarDesde={T.titulo} />
      <Audio src={staticFile('precio-mezcla.wav')} />
    </AbsoluteFill>
  );
};
