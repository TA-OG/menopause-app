/**
 * The flower. Petals are what she earns, so progress to the next level is a
 * flower filling in, one petal at a time — not a ring, not a bar.
 *
 * Why this and not a stock progress ring with an emoji in it: a ring is what
 * every app has, and an emoji is whatever the phone's vendor drew. This is
 * drawn for Aunty Mel, in her colours, and it means something (petals).
 *
 * Details that keep it from looking machine-stamped:
 *   - Petals are not identical: each has a fixed, deterministic tilt and length
 *     so the flower looks gathered rather than rotated-copied. Deterministic
 *     (no Math.random) so server and client render the same SVG.
 *   - The petal being earned right now is part-filled, so progress is visible
 *     before a whole petal lands.
 *   - Decorative: aria-hidden. Whatever it shows is also said in text beside it.
 */

const PETALS = 8
// Hand-tuned wobble, repeated by index. Degrees of tilt and a length scale.
const TILT = [0, 2.5, -2, 3, -3, 1.5, -2.5, 2]
const LEN = [1, 0.94, 1.04, 0.97, 1.02, 0.93, 1.03, 0.98]

// A petal pointing up from the centre (50,50): fuller toward the tip than the
// base, with a slight asymmetry, like a real one.
const PETAL = 'M50 53 C 41.5 45, 39 23, 49.5 7 C 60.5 21, 60 44, 50 53 Z'

export type BloomTone = 'onDark' | 'onLight'

export default function Bloom({
  fraction,
  size = 88,
  tone = 'onDark',
  mark = 'none',
  unfurl = false,
  className = '',
}: {
  /** 0–1: how far the flower is filled. 1 = every petal solid. */
  fraction: number
  size?: number
  tone?: BloomTone
  /** 'check' draws a small tick in the centre: today is done. */
  mark?: 'none' | 'check'
  /** Petals open one after another on mount (the level-up). */
  unfurl?: boolean
  className?: string
}) {
  const f = Math.min(1, Math.max(0, fraction))
  const solidCount = Math.floor(f * PETALS)
  const partial = f * PETALS - solidCount

  const fill = tone === 'onDark' ? '#f9b0de' : '#c653a0'
  const line = tone === 'onDark' ? '#f9b0de' : '#a63d82'
  const centre = '#fcd34d'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={className}
    >
      {Array.from({ length: PETALS }, (_, i) => {
        const filled = i < solidCount
        const isPartial = i === solidCount && partial > 0
        return (
          <g
            key={i}
            transform={`rotate(${i * (360 / PETALS) + TILT[i]} 50 50) translate(50 50) scale(${LEN[i]}) translate(-50 -50)`}
          >
            {/* The animation lives on this inner group: a CSS transform on the
                outer one would REPLACE its transform attribute and stack every
                petal on top of the others. */}
            <g
              className={unfurl ? 'am-petal' : undefined}
              style={unfurl ? ({ '--am-i': i } as React.CSSProperties) : undefined}
            >
              <path
                d={PETAL}
                fill={filled ? fill : isPartial ? fill : 'none'}
                fillOpacity={filled ? 1 : isPartial ? 0.25 + partial * 0.5 : 0}
                stroke={line}
                strokeOpacity={filled ? 0 : 0.5}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </g>
          </g>
        )
      })}
      <circle cx="50" cy="50" r="7.5" fill={centre} />
      {mark === 'check' && (
        <path
          d="M46.2 50.4 L49.2 53.4 L54.2 47.2"
          fill="none"
          stroke="#6b204f"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}
