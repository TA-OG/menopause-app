import { useTranslations } from "next-intl";
import { firstDays } from "@/lib/first-days";
import type { GamificationSummary } from "@/lib/gamification-summary";

/**
 * "Your first days" — four steps, one already ticked.
 *
 * It answers "what do I do first?" (the exact question the lost user had) and
 * it is the same list for everyone, in the same order: check in, try one thing,
 * read one thing. Each step shows what it is worth. It retires itself (see
 * showFirstDays), so it is scaffolding for week one and not a permanent chore
 * list. No supplement step exists and none may be added.
 */
const STEP_EMOJI: Record<string, string> = {
  intake: "🌸",
  checkin: "💬",
  try: "🌿",
  read: "📖",
};

export default function FirstDaysStrip({
  progress,
}: {
  progress: GamificationSummary;
}) {
  const t = useTranslations("Gamification.firstDays");
  const f = firstDays(progress);

  return (
    <section
      aria-labelledby="first-days-heading"
      className="rounded-3xl border border-brand-200 bg-gradient-to-br from-cream via-white to-brand-50 p-5 shadow-md shadow-brand-600/10"
    >
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2
          id="first-days-heading"
          className="text-lg font-bold text-brand-900"
        >
          <span aria-hidden="true">🌸 </span>
          {t("title")}
        </h2>
        <span className="text-sm font-medium text-brand-700">
          {t("progress", { done: f.doneCount, total: f.total })}
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={f.total}
        aria-valuenow={f.doneCount}
        aria-label={t("title")}
        className="mb-4 h-3 overflow-hidden rounded-full bg-brand-100"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand-600 via-blush-500 to-amber-300 transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${f.fraction * 100}%` }}
        />
      </div>

      <ol className="flex flex-col gap-2">
        {f.steps.map((step) => {
          const isNext = f.next?.id === step.id;
          const body = (
            <>
              <span
                aria-hidden="true"
                className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-base font-bold ${
                  step.done
                    ? "bg-gradient-to-br from-brand-600 to-blush-500 text-white shadow-sm"
                    : isNext
                      ? "bg-white text-lg shadow ring-2 ring-brand-400"
                      : "bg-white/70 text-lg ring-1 ring-brand-200"
                }`}
              >
                {step.done ? "✓" : STEP_EMOJI[step.id]}
              </span>
              <span
                className={`flex-1 text-base ${
                  step.done ? "text-gray-500" : "font-medium text-gray-900"
                }`}
              >
                {t(`steps.${step.id}`)}
                {step.done && <span className="sr-only"> — {t("done")}</span>}
              </span>
              {!step.done && step.xp !== null && (
                <span className="flex-shrink-0 rounded-full bg-amber-200 px-2.5 py-0.5 text-sm font-bold text-amber-950">
                  {t("xp", { xp: step.xp })}
                </span>
              )}
            </>
          );
          const row = "flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5";
          return (
            <li key={step.id}>
              {step.href && !step.done ? (
                <a
                  href={step.href}
                  aria-current={isNext ? "step" : undefined}
                  className={`${row} ${isNext ? "bg-white shadow-sm" : ""} transition hover:bg-white hover:shadow-sm`}
                >
                  {body}
                </a>
              ) : (
                <div className={row}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
