// EP19 final: one-take Blender frames (30 fps) + word captions + pop-ups + underwater tint + mix.
import React from 'react';
import { AbsoluteFill, Audio, Img, continueRender, delayRender, staticFile, useCurrentFrame } from 'remotion';
import W from './words19.json';
export const LEN19 = 1150;
const useFont = () => { // same caption font as EP16-18, without pulling in their 3D code (the cloud render only has this folder)
  const [h] = React.useState(() => delayRender('font19'));
  React.useEffect(() => { new FontFace('M16', `url(${staticFile('fonts/Montserrat-ExtraBold.ttf')})`).load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); }).finally(() => continueRender(h)); }, [h]);
};
type Cap = [number, number, string];
const WORDS = (W as [string, number, number][]).map(([w, a, b]) => [Math.round(a * 30), Math.round(b * 30), w] as Cap);
const CAPS: Cap[] = (() => { const o: Cap[] = []; let c: Cap[] = []; const fl = () => { if (c.length) o.push([c[0][0], c[c.length - 1][1] + 10, c.map((x) => x[2]).join(' ')]); c = []; };
  WORDS.forEach((w) => { if (c.length && (c.map((x) => x[2]).join(' ').length + w[2].length > 15 || c.length >= 3)) fl(); c.push(w); if (/[.,?!]$/.test(w[2])) fl(); }); fl(); for (let i = 0; i + 1 < o.length; i++) o[i][1] = Math.min(o[i][1], o[i + 1][0]); return o; })();
const KEY = /^(panama|oil|puddle|mind|french|twenty|thousand|fever|malaria|swamps|gorgas|mosquitoes|water|puddles|barrels|pots|snorkel|everywhere|film|air|waste|money|1906|gone|1914|opened|can)\b/i;
const out = (x: number) => { const u = Math.max(0, Math.min(1, x)); return 1 - (1 - u) * (1 - u); };
const ink: React.CSSProperties = { fontFamily: 'M16', color: '#fff', WebkitTextStroke: '18px #1b1430', paintOrder: 'stroke', position: 'absolute', width: 1080, textAlign: 'center', whiteSpace: 'nowrap' } as React.CSSProperties;
const Pop: React.FC<{ a: number; b: number; top: number; size: number; color?: string; rot?: number; children: React.ReactNode }> = ({ a, b, top, size, color = '#ffd23f', rot = 0, children }) => {
  const f = useCurrentFrame() - a * 30, L = (b - a) * 30; if (f < 0 || f > L) return null; const k = out(f / 6);
  return <div style={{ ...ink, top, fontSize: size, color, opacity: Math.min(1, (L - f) / 5), transform: `scale(${0.4 + 0.6 * k + 0.1 * Math.sin(f * 0.6) * (1 - k)}) rotate(${rot}deg)` }}>{children}</div>;
};
const Under: React.FC = () => { // inside the water tank, 21.6 - 23.7 s
  const f = useCurrentFrame(), k = Math.max(0, Math.min(1, (f - 648) / 3, (712 - f) / 3)); if (k <= 0) return null;
  return <AbsoluteFill style={{ opacity: k }}><AbsoluteFill style={{ background: 'linear-gradient(rgba(90,220,190,.22), rgba(6,70,70,.5))' }} />
    <svg width={1080} height={1920}>{Array.from({ length: 34 }, (_, i) => { const s = (i * 137.5) % 100 / 100, r = 5 + (i * 53 % 17), y = 1960 - ((f - 640) * (9 + s * 12) + i * 211) % 2000; return <circle key={i} cx={(i * 331) % 1080 + Math.sin(f * .15 + i) * 18} cy={y} r={r} fill="rgba(220,255,245,.22)" stroke="rgba(235,255,250,.75)" strokeWidth={3} />; })}</svg></AbsoluteFill>;
};
export const Ep19: React.FC<{ dir?: string; step?: number; audio?: string }> = ({ dir = 'ep19/full', step = 1, audio = 'ep19/ep19_mix.wav' }) => {
  const F = useCurrentFrame(); useFont(); const cap = CAPS.find(([a, b]) => F >= a && F < b);
  return <AbsoluteFill style={{ background: '#111' }}>
    <Img src={staticFile(`${dir}/f${String(F - (F % step)).padStart(4, '0')}.jpg`)} style={{ width: 1080, height: 1920 }} /><Under />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, transparent 66%, rgba(10,14,20,.3) 100%)' }} />
    <Pop a={7.75} b={9.3} top={300} size={210} color="#ff7a5c" rot={-4}>20,000</Pop>
    <Pop a={16.05} b={16.9} top={290} size={130} rot={-5}>MOSQUITOES!</Pop>
    <Pop a={27.4} b={28.05} top={300} size={180} color="#7ee0ff">NO AIR</Pop>
    <Pop a={31.5} b={33.4} top={280} size={260} color="#9cff8a" rot={-4}>1906</Pop>
    <Pop a={34.1} b={35.6} top={280} size={260} rot={4}>1914</Pop>
    {cap && <div style={{ ...ink, top: 1430, fontSize: 92, transform: `scale(${0.88 + 0.12 * out((F - cap[0]) / 4)})` }}>{cap[2].split(' ').map((w, i) => <span key={i} style={{ color: KEY.test(w) ? '#ffd23f' : '#fff' }}>{i ? ' ' : ''}{w}</span>)}</div>}
    <Audio src={staticFile(audio)} />
  </AbsoluteFill>;
};
