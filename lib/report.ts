/**
 * Tell us about a failure the site handled itself (a picture that did not arrive, say).
 * Crashes report themselves. Notes wait here until lib/monitor.ts has loaded.
 */
export type Problem = { error?: unknown; what?: string; detail?: Record<string, string> }
declare global { interface Window { problems?: Problem[] } }

/** Chrome says this when someone leaves a page before its fade has finished. Nothing is wrong. */
export const HARMLESS = /ViewTransition|Transition was (?:aborted|skipped)/

export const report = (what: string, detail: Record<string, string> = {}) => {
  if (!navigator.onLine) return // nothing is broken, the phone is just offline
  (window.problems ??= []).push({ what, detail })
  window.dispatchEvent(new Event('problem'))
}
