import { useTranslations } from "next-intl";
import { returnPrompt } from "@/lib/return-prompt";
import { nextLevelNudge } from "@/lib/first-days";
import type { GamificationSummary } from "@/lib/gamification-summary";

/**
 * A single warm line above the check-in card on a return visit — her day 2, or
 * her first time back after any gap. Rules live in return-prompt.ts (no
 * "missed", no countdowns, in-app only); this only renders them.
 */
export default function ReturnPrompt({
  progress,
}: {
  progress: GamificationSummary;
}) {
  const t = useTranslations("Gamification.returnPrompt");
  const kind = returnPrompt(progress);
  if (!kind) return null;
  const { nextLevel } = nextLevelNudge(progress);

  return (
    <div
      role="note"
      className="flex items-center gap-3 rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50 to-brand-50 p-4 shadow-sm"
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-white text-3xl shadow"
      >
        {kind === "day2" ? "🌱" : "👋"}
      </span>
      <p className="text-base text-brand-900">
        <span className="block font-semibold">{t(`${kind}.title`)}</span>
        <span className="block text-brand-800">
          {t(`${kind}.body`, { level: nextLevel })}
        </span>
      </p>
    </div>
  );
}
