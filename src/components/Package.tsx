import { useId, type ReactNode } from 'react'

export type Category = 'jam' | 'dried_fruit' | 'fruit_leather' | 'fruit_pulp' | 'honey'

type Props = {
  category: Category
  color: string
  size?: 'sm' | 'md' | 'lg'
  /** Screen reader text; without it the drawing is decorative. */
  title?: string
}

const WIDTH = { sm: 64, md: 120, lg: 176 }
const NAVY = '#23305E'
const OCHRE = '#C9A15A'
const CREAM = '#FBF6EC'
const KRAFT = '#D7BC8E'

/** Mixes a #rrggbb toward white (t>0) or black (t<0). */
export function shade(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16)
  const end = t > 0 ? 255 : 0
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (end - v) * Math.abs(t)))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

const stroke = { stroke: NAVY, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/** Cream oval label shared by the whole family. */
function Label({ cx, cy, rx, ry, color }: { cx: number; cy: number; rx: number; ry: number; color: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={CREAM} {...stroke} strokeWidth={2.5} />
      <ellipse cx={cx} cy={cy} rx={rx - 4} ry={ry - 4} fill="none" stroke={color} strokeWidth={1.6} strokeDasharray="3 2.5" />
      <path d={`M${cx - 7} ${cy + 1} q7 -8 14 0 q-7 8 -14 0z`} fill={color} />
      <path d={`M${cx} ${cy - 4} q2 -4 5 -4`} fill="none" stroke="#4E9A2E" strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

/** Same light for all: vertical highlight on the left + a dot. */
function Shine({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  return (
    <g stroke="white" strokeLinecap="round" fill="none" opacity={0.75}>
      <path d={`M${x} ${y1} Q${x - 2} ${(y1 + y2) / 2} ${x + 1} ${y2}`} strokeWidth={5} />
      <path d={`M${x + 8} ${y1 - 1} v4`} strokeWidth={3.5} />
    </g>
  )
}

function Fill({ id, color }: { id: string; color: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={shade(color, 0.08)} />
      <stop offset="1" stopColor={shade(color, -0.38)} />
    </linearGradient>
  )
}

function Jar({ id, color }: { id: string; color: string }) {
  return (
    <>
      <defs>
        <Fill id={`${id}r`} color={color} />
        <pattern id={`${id}t`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={shade(color, 0.7)} />
          <rect width="4" height="8" fill={color} opacity={0.45} />
          <rect width="8" height="4" fill={color} opacity={0.45} />
        </pattern>
      </defs>
      <path d="M28 52Q28 46 34 46H86Q92 46 92 52V124Q92 134 82 134H38Q28 134 28 124Z" fill="#E8F1F2" />
      <path d="M32 58H88V122Q88 130 80 130H40Q32 130 32 122Z" fill={`url(#${id}r)`} />
      <path d="M28 52Q28 46 34 46H86Q92 46 92 52V124Q92 134 82 134H38Q28 134 28 124Z" fill="white" fillOpacity={0.12} {...stroke} />
      <rect x="35" y="36" width="50" height="12" rx="3" fill="#E8F1F2" {...stroke} />
      {/* Gingham cloth */}
      <path d="M22 36Q20 20 36 16Q60 9 84 16Q100 20 98 36Q92 47 85 40Q79 49 72 41Q66 50 60 42Q54 50 48 41Q41 49 35 40Q28 47 22 36Z" fill={`url(#${id}t)`} {...stroke} />
      {/* Twine with bow */}
      <path d="M27 38Q60 47 93 38" fill="none" stroke={OCHRE} strokeWidth={3.2} strokeLinecap="round" />
      <path d="M60 43q-11 -9 -13 1q4 5 13 -1q11 -9 13 1q-4 5 -13 -1M60 43l-5 10M60 43l5 10" fill="none" stroke={OCHRE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <Shine x={38} y1={64} y2={118} />
      <Label cx={60} cy={94} rx={22} ry={16} color={color} />
    </>
  )
}

function HoneyJar({ id, color }: { id: string; color: string }) {
  return (
    <>
      <defs><Fill id={`${id}r`} color={color} /></defs>
      <path d="M16 74Q16 66 24 66H96Q104 66 104 74V126Q104 134 96 134H24Q16 134 16 126Z" fill="#E8F1F2" />
      <path d="M20 78H100V124Q100 130 94 130H26Q20 130 20 124Z" fill={`url(#${id}r)`} />
      <path d="M16 74Q16 66 24 66H96Q104 66 104 74V126Q104 134 96 134H24Q16 134 16 126Z" fill="white" fillOpacity={0.12} {...stroke} />
      <rect x="28" y="58" width="64" height="10" rx="3" fill="#E8F1F2" {...stroke} />
      <rect x="22" y="42" width="76" height="18" rx="5" fill={OCHRE} {...stroke} />
      <path d="M32 47v8M42 47v8M52 47v8M62 47v8M72 47v8M82 47v8" stroke={shade(OCHRE, -0.3)} strokeWidth={2} strokeLinecap="round" />
      {/* Drip falling from the lid */}
      <path d="M80 60V73Q80 80 85.5 80Q91 80 91 73Q91 67 88 60Z" fill={color} {...stroke} strokeWidth={2.5} />
      <path d="M84 70v3" stroke="white" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
      <Shine x={26} y1={84} y2={122} />
      <Label cx={58} cy={102} rx={24} ry={15} color={color} />
    </>
  )
}

function Pouch({ id, color }: { id: string; color: string }) {
  const teeth = Array.from({ length: 17 }, (_, i) => `l2 ${i % 2 ? 3 : -3}`).join(' ')
  const slices: [number, number, number][] = [[48, 63, 10], [70, 60, 9], [58, 82, 10], [79, 81, 8], [40, 86, 7]]
  return (
    <>
      <defs>
        <clipPath id={`${id}v`}><rect x="36" y="50" width="48" height="46" rx="10" /></clipPath>
      </defs>
      <path d="M27 30H93L99 127Q99 134 92 134H28Q21 134 21 127Z" fill={KRAFT} {...stroke} />
      <path d={`M27 31V22 ${teeth} V31Z`} fill={shade(KRAFT, -0.15)} {...stroke} strokeWidth={2.5} />
      <path d="M28 40H92" stroke={NAVY} strokeWidth={2} strokeDasharray="4 3" strokeLinecap="round" />
      <rect x="36" y="50" width="48" height="46" rx="10" fill="#F4F8F8" />
      <g clipPath={`url(#${id}v)`}>
        {slices.map(([x, y, r], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={r} fill={color} stroke={shade(color, -0.35)} strokeWidth={1.5} />
            <circle cx={x} cy={y} r={r * 0.62} fill={shade(color, 0.35)} />
            <circle cx={x} cy={y} r={1.4} fill={shade(color, -0.45)} />
          </g>
        ))}
      </g>
      <rect x="36" y="50" width="48" height="46" rx="10" fill="white" fillOpacity={0.15} {...stroke} strokeWidth={2.5} />
      <Shine x={42} y1={56} y2={90} />
      <Label cx={60} cy={114} rx={20} ry={12} color={color} />
    </>
  )
}

function Rolls({ id, color }: { id: string; color: string }) {
  const roll = (x: number, top: number) => (
    <g key={x}>
      <path d={`M${x} ${top}V126Q${x} 132 ${x + 13} 132Q${x + 26} 132 ${x + 26} 126V${top}`} fill={`url(#${id}r)`} {...stroke} />
      <ellipse cx={x + 13} cy={top} rx={13} ry={6} fill={shade(color, 0.3)} {...stroke} />
      <path d={`M${x + 13} ${top}m-2 0a2 1.5 0 1 1 4 0a5 3 0 1 1 -9 0a8 4.5 0 1 1 15 0`} fill="none" stroke={shade(color, -0.35)} strokeWidth={1.5} strokeLinecap="round" />
      <path d={`M${x + 5} ${top + 12}V122`} stroke="white" strokeWidth={3.5} strokeLinecap="round" opacity={0.6} />
    </g>
  )
  return (
    <>
      <defs><Fill id={`${id}r`} color={color} /></defs>
      {roll(18, 48)}
      {roll(76, 50)}
      {roll(47, 36)}
      {/* Ribbon */}
      <path d="M16 90Q60 98 104 90V100Q60 108 16 100Z" fill="#E8457E" {...stroke} strokeWidth={2.5} />
      <path d="M60 92q-14 -12 -16 0q3 7 16 0q14 -12 16 0q-3 7 -16 0" fill="#F7B8CF" {...stroke} strokeWidth={2.5} />
      <Label cx={60} cy={114} rx={18} ry={12} color={color} />
    </>
  )
}

function Cup({ id, color }: { id: string; color: string }) {
  return (
    <>
      <defs><Fill id={`${id}r`} color={color} /></defs>
      <path d="M20 46H100L90 129Q89 134 84 134H36Q31 134 30 129Z" fill="#EEF4F5" />
      <path d="M25 56H95L87 127H33Z" fill={`url(#${id}r)`} />
      {/* Frost */}
      <g fill="white" opacity={0.55}>
        <circle cx="76" cy="64" r="2" /><circle cx="84" cy="74" r="1.5" /><circle cx="70" cy="118" r="1.6" /><circle cx="44" cy="70" r="1.4" />
      </g>
      <path d="M20 46H100L90 129Q89 134 84 134H36Q31 134 30 129Z" fill="white" fillOpacity={0.12} {...stroke} />
      <rect x="15" y="38" width="90" height="11" rx="5" fill={CREAM} {...stroke} />
      <path d="M22 43.5H98" stroke={OCHRE} strokeWidth={2} strokeDasharray="2 3" strokeLinecap="round" />
      <Shine x={32} y1={62} y2={116} />
      <Label cx={60} cy={94} rx={22} ry={15} color={color} />
      {/* Snowflake: it's sold frozen */}
      <g transform="translate(97 22)" stroke="#0E6F7A" strokeWidth={2.4} strokeLinecap="round" fill="none">
        {[0, 60, 120].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 -10V10M-3 -7L0 -4L3 -7M-3 7L0 4L3 7" />
          </g>
        ))}
      </g>
    </>
  )
}

const DRAWING: Record<Category, (p: { id: string; color: string }) => ReactNode> = {
  jam: Jar,
  honey: HoneyJar,
  dried_fruit: Pouch,
  fruit_leather: Rolls,
  fruit_pulp: Cup,
}

export function Package({ category, color, size = 'md', title }: Props) {
  const id = 'p' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const Drawing = DRAWING[category]
  const w = WIDTH[size]
  return (
    <svg
      viewBox="0 0 120 145"
      width={w}
      height={(w * 145) / 120}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className="shrink-0 overflow-visible"
    >
      <ellipse cx="60" cy="139" rx="44" ry="5" fill={NAVY} opacity={0.16} />
      <Drawing id={id} color={color} />
    </svg>
  )
}
