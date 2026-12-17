import { useTranslations } from "next-intl";
import type { GamificationSummary } from "@/lib/gamification-summary";
import { nextLevelNudge } from "@/lib/first-days";
import { XP } from "@/lib/gamification";

/**
 * The first thing under the greeting: "How are you feeling today?" now has an
 * answer one tap away. The greeting asks; this card is where she answers.
 *
 * Why it looks like this (do not strip these without a reason):
 *   - The ring is her progress to the next level. On day one it is empty, and
 *     that is honest: level 1 → 2 is only 40 XP and one check-in is 15 of it,
 *     so the goal is visible and near. (The head start she is given lives in
 *     FirstDaysStrip, where the intake step really is already done.)
 *   - It "breathes" only while today's check-in is still to do, and stops the
 *     moment she has done it: an invitation, then rest. Never urgent colour,
 *     never a countdown, never loss language.
 *   - The XP chip states what one tap is worth. It rewards LOGGING — the same
 *     15 XP on a bad day as a good one — so it cannot nudge anyone to
 *     under-report how they feel.
 *   - Server component: no JS needed, nothing to flash on first paint.
 */

const R = 26;
const CIRC = 2 * Math.PI * R;

export default function CheckInHero({
  progress,
}: {
  progress: GamificationSummary;
}) {
  const t = useTranslations("Gamification");
  const d = useTranslations("Dashboard");
  const { streak, level } = progress;
  const { xpToNext, nextLevel } = nextLevelNudge(progress);
  const percent = Math.round(level.fraction * 100);
  const done = streak.activeToday;

  const streakLine = done
    ? t("streakSafe")
    : streak.atRisk
      ? t("streakAtRisk")
      : t("streakNone");

  return (
    <a
      href="/symptom-checkin"
      className="relative flex min-h-11 items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-blush-500 p-5 text-white shadow-lg shadow-brand-600/30 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      {/* Sunshine glow + sparkles from the logo palette: decorative only */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-amber-300/40 blur-2xl"
      />
      <span
        aria-hidden="true"
        className="am-twinkle pointer-events-none absolute right-5 top-3 text-lg"
      >
        ✨
      </span>
      <span
        aria-hidden="true"
        className="am-twinkle pointer-events-none absolute bottom-3 right-12 text-xs"
        style={{ animationDelay: "1.1s" }}
      >
        ✨
      </span>
      <span
        className={`relative flex-shrink-0 rounded-full bg-white/15 p-1 ${done ? "" : "am-ring-breathe"}`}
      >
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r={R}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="6"
          />
          <circle
            cx="32"
            cy="32"
            r={R}
            fill="none"
            stroke="#fcd34d"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - level.fraction)}
            transform="rotate(-90 32 32)"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-3xl"
        >
          {done ? "✅" : streak.current > 0 ? "🔥" : "🌱"}
        </span>
      </span>

      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xl font-bold leading-snug">
          {d("logSymptoms")}
        </span>
        <span className="text-base text-white/90">{streakLine}</span>
        <span className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          {!done && (
            <span className="rounded-full bg-amber-300 px-3 py-1 font-bold text-brand-950 shadow-sm">
              {t("hero.xpChip", { xp: XP.checkin })}
            </span>
          )}
          <span className="text-white/85">
            {t("hero.toLevel", { xp: xpToNext, level: nextLevel })}
          </span>
        </span>
        <span className="sr-only">
          {t("hero.ringLabel", {
            level: level.level,
            percent,
            next: nextLevel,
          })}
        </span>
      </span>
    </a>
  );
}
