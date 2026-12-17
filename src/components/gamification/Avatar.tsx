import { useId } from "react";
import {
  ACCESSORY_SLOTS,
  HAIR_HEX,
  OUTFIT_HEX,
  SKIN_HEX,
  avatarEffects,
  type AvatarConfig,
} from "@/lib/avatar";

interface Props {
  config: AvatarConfig;
  level: number;
  totalXp: number;
  /** Badge tiers earned: each one is a star on her tiara or belt. */
  starsEarned: number;
  /** Accessible description, already translated. */
  label: string;
  /** Pixel width; height follows. */
  size?: number;
  /** Turn off twinkling (previews in lists). Reduced-motion is honoured anyway. */
  animate?: boolean;
}

/** Star and glint yellow: the logo's "y". */
const GOLD = "#FFC83D";

/** Five-point star centred on (cx, cy). */
function starPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(
      `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`,
    );
  }
  return pts.join(" ");
}

/** Four-point sparkle glint. */
function sparklePath(cx: number, cy: number, r: number): string {
  const k = r * 0.28;
  return `M${cx} ${cy - r} Q${cx + k} ${cy - k} ${cx + r} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + r} Q${cx - k} ${cy + k} ${cx - r} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`;
}

/** Tiara arc: start, control point, end. Wide enough that nine stars do not overlap. */
const TIARA = [
  { x: 62, y: 100 },
  { x: 120, y: 34 },
  { x: 178, y: 100 },
] as const;
const TIARA_PATH = `M${TIARA[0].x} ${TIARA[0].y} Q${TIARA[1].x} ${TIARA[1].y} ${TIARA[2].x} ${TIARA[2].y}`;

/** The belt sits inside the circular frame (which ends at y=258). */
const BELT = { x: 56, y: 222, w: 128, h: 24 };

/** Point on the tiara's quadratic curve, t in 0..1. */
function tiaraPoint(t: number): { x: number; y: number } {
  const [p0, p1, p2] = TIARA;
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

/** Star slot centres: the tiara arc, or evenly along the belt. */
export function accessorySlots(
  accessory: AvatarConfig["accessory"],
): { x: number; y: number; r: number }[] {
  return Array.from({ length: ACCESSORY_SLOTS }, (_, i) => {
    const t = i / (ACCESSORY_SLOTS - 1);
    if (accessory === "tiara") {
      const p = tiaraPoint(t);
      // Taller towards the middle, like a real tiara.
      return { x: p.x, y: p.y - 6, r: 5.5 + 3.5 * (1 - Math.abs(t - 0.5) * 2) };
    }
    return {
      x: BELT.x + 12 + i * ((BELT.w - 24) / (ACCESSORY_SLOTS - 1)),
      y: BELT.y + BELT.h / 2,
      r: 6.5,
    };
  });
}

/** Fixed glint positions around the figure; the first N are drawn. */
const SPARKLE_SPOTS = [
  [38, 60, 9],
  [204, 78, 8],
  [26, 150, 7],
  [214, 160, 9],
  [52, 30, 6],
  [190, 34, 7],
  [30, 230, 8],
  [210, 232, 7],
  [78, 14, 6],
  [166, 12, 7],
  [18, 100, 5],
  [222, 118, 6],
  [44, 190, 6],
  [198, 196, 6],
] as const;

const SPARKLE_COLOURS = [GOLD, "#FFFFFF", "#F37EC5", "#FFE08A"] as const;

/**
 * Her avatar: a calm half-length figure that glows and glitters as she
 * progresses. A tiara or belt gathers a gold star for each badge tier earned;
 * empty slots show as faint outlines so there is always something to gather.
 *
 * Pure SVG, no client JS. Twinkling is a CSS animation (globals.css) that is
 * switched off for prefers-reduced-motion.
 */
export default function Avatar({
  config,
  level,
  totalXp,
  starsEarned,
  label,
  size = 200,
  animate = true,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const fx = avatarEffects(level, totalXp, starsEarned);
  const skin = SKIN_HEX[config.skin];
  const hair = HAIR_HEX[config.hairColor];
  const outfit = OUTFIT_HEX[config.outfit];
  const slots = accessorySlots(config.accessory);
  const twinkle = animate ? "am-twinkle" : "";

  const glowOpacity = [0, 0.16, 0.28, 0.4, 0.55][fx.tier];
  const sheenOpacity = [0, 0, 0.18, 0.3, 0.45][fx.tier];

  // Hair that sits BEHIND the head and shoulders.
  const hairBack = (() => {
    switch (config.hairStyle) {
      case "bob":
        return (
          <path
            d="M66 122 C58 56 182 56 174 122 L178 166 C150 176 90 176 62 166Z"
            fill={hair}
          />
        );
      case "long":
        return (
          <path
            d="M64 120 C56 54 184 54 176 120 L190 262 C150 276 90 276 50 262Z"
            fill={hair}
          />
        );
      case "curly":
        return (
          <g fill={hair}>
            {[
              [70, 104, 19],
              [170, 104, 19],
              [82, 72, 21],
              [120, 60, 23],
              [158, 72, 21],
              [62, 140, 17],
              [178, 140, 17],
            ].map(([cx, cy, r]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
          </g>
        );
      case "bun":
        return <circle cx="120" cy="64" r="18" fill={hair} />;
      default:
        return null;
    }
  })();

  // Hair that sits IN FRONT of the forehead.
  const hairFront =
    config.hairStyle === "wrap" ? (
      <g>
        {/* Covers the hair and falls past the ears; a knot at one side */}
        <path
          d="M64 146 C54 50 186 50 176 146 C168 108 72 108 64 146Z"
          fill={outfit}
        />
        <path
          d="M70 100 C100 82 140 82 170 100"
          stroke="#FFFFFF"
          strokeOpacity="0.5"
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M72 116 C102 98 138 98 168 116"
          stroke="#FFFFFF"
          strokeOpacity="0.3"
          strokeWidth="3"
          fill="none"
        />
        <circle cx="172" cy="78" r="14" fill={outfit} />
        <circle cx="172" cy="78" r="6" fill="#FFFFFF" fillOpacity="0.35" />
      </g>
    ) : (
      <path
        d="M70 116 C68 58 172 58 170 116 C150 92 92 92 70 116Z"
        fill={hair}
      />
    );

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 240 300"
      width={size}
      height={(size * 300) / 240}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#FFF5DB" />
          <stop offset="100%" stopColor="#FCD8EF" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor={GOLD} stopOpacity="0" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF66C4" />
          <stop offset="50%" stopColor="#FFA86B" />
          <stop offset="100%" stopColor="#FFD25A" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE27A" />
          <stop offset="100%" stopColor="#FFB52E" />
        </linearGradient>
        <clipPath id={`${uid}-frame`}>
          <circle cx="120" cy="150" r="108" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${uid}-frame)`}>
        <circle cx="120" cy="150" r="108" fill={`url(#${uid}-bg)`} />

        {hairBack}

        {/* Outfit */}
        <path
          d="M44 300 C44 232 82 204 120 204 C158 204 196 232 196 300Z"
          fill={outfit}
        />
        {sheenOpacity > 0 && (
          <path
            d="M44 300 C44 232 82 204 120 204 C158 204 196 232 196 300Z"
            fill={`url(#${uid}-sheen)`}
            opacity={sheenOpacity}
          />
        )}

        {/* Neck and head */}
        <rect x="106" y="170" width="28" height="42" rx="10" fill={skin} />
        <ellipse cx="120" cy="120" rx="48" ry="56" fill={skin} />

        {/* Calm face: closed eyes, soft smile, a hint of colour */}
        <path
          d="M94 124 Q102 131 110 124"
          stroke="#3A2A2A"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M130 124 Q138 131 146 124"
          stroke="#3A2A2A"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M107 148 Q120 160 133 148"
          stroke="#8A3B3B"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="90" cy="140" r="7" fill="#F37EC5" opacity="0.28" />
        <circle cx="150" cy="140" r="7" fill="#F37EC5" opacity="0.28" />

        {hairFront}

        {/* Belt, if chosen: a band at the waist */}
        {config.accessory === "belt" && (
          <g>
            <rect
              x={BELT.x}
              y={BELT.y}
              width={BELT.w}
              height={BELT.h}
              rx="12"
              fill={`url(#${uid}-gold)`}
            />
            <rect
              x={BELT.x}
              y={BELT.y}
              width={BELT.w}
              height={BELT.h}
              rx="12"
              fill="none"
              stroke="#D98E0B"
              strokeOpacity="0.5"
            />
          </g>
        )}

        {/* Tiara, if chosen */}
        {config.accessory === "tiara" && (
          <path
            d={TIARA_PATH}
            stroke={`url(#${uid}-gold)`}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Star slots: earned = gold, still to gather = faint outline */}
        {slots.map((slot, i) => (
          <polygon
            key={i}
            points={starPoints(slot.x, slot.y, slot.r)}
            data-star={i < fx.stars ? "earned" : "empty"}
            className={i < fx.stars ? twinkle : undefined}
            style={
              i < fx.stars
                ? {
                    animationDelay: `${(i * 0.37).toFixed(2)}s`,
                    transformOrigin: `${slot.x}px ${slot.y}px`,
                  }
                : undefined
            }
            fill={i < fx.stars ? GOLD : "none"}
            stroke={i < fx.stars ? "#B9770E" : GOLD}
            strokeOpacity={i < fx.stars ? 1 : 0.4}
            strokeWidth={i < fx.stars ? 0.8 : 1}
            strokeDasharray={i < fx.stars ? undefined : "2 2"}
          />
        ))}
      </g>

      {/* Radiance rings: stronger with level */}
      {glowOpacity > 0 && (
        <circle
          cx="120"
          cy="150"
          r="108"
          fill={`url(#${uid}-glow)`}
          opacity={glowOpacity}
        />
      )}
      {/* The ring wears the logo's pink-to-peach-to-yellow gradient */}
      <circle
        cx="120"
        cy="150"
        r="108"
        fill="none"
        stroke={`url(#${uid}-ring)`}
        strokeOpacity={0.55 + fx.tier * 0.11}
        strokeWidth={3 + fx.tier}
      />

      {/* Sparkles: more as she levels and earns */}
      {SPARKLE_SPOTS.slice(0, fx.sparkles).map(([x, y, r], i) => (
        <path
          key={i}
          data-sparkle=""
          d={sparklePath(x, y, r)}
          fill={SPARKLE_COLOURS[i % SPARKLE_COLOURS.length]}
          className={twinkle}
          style={{
            animationDelay: `${(i * 0.29).toFixed(2)}s`,
            transformOrigin: `${x}px ${y}px`,
          }}
        />
      ))}
    </svg>
  );
}
