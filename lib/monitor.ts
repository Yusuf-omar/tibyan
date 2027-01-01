import {
  breadcrumbsIntegration, BrowserClient, browserTracingIntegration, dedupeIntegration, defaultStackParser, eventFiltersIntegration,
  getCurrentScope, globalHandlersIntegration, httpContextIntegration, linkedErrorsIntegration, makeFetchTransport,
} from '@sentry/browser'
import { HARMLESS } from './report'

/** Starts Sentry. Loaded on its own after the page is up, so it never delays reading. */
export const start = () => {
  const client = new BrowserClient({
    // Not a secret: it can only send reports in, never read them.
    dsn: 'https://08214981721f0ee5023033d7a67562ad@o4512613901991936.ingest.de.sentry.io/4512694507602000',
    release: process.env.NEXT_PUBLIC_RELEASE,
    environment: location.hostname === 'tibyan-mushaf.vercel.app' ? 'production' : 'preview',
    transport: makeFetchTransport, stackParser: defaultStackParser,
    // Errors, and how long pages take. No names, no IP addresses, no recording of the screen. Sentry still guesses the city: app/about says so.
    integrations: [breadcrumbsIntegration(), globalHandlersIntegration(), linkedErrorsIntegration(), dedupeIntegration(), httpContextIntegration(), eventFiltersIntegration(), browserTracingIntegration()],
    dataCollection: { userInfo: false }, // on by default in this version: it stores the visitor's address and city
    tracesSampleRate: 0.5,
    ignoreErrors: [HARMLESS],
    allowUrls: [location.origin], // not errors from browser extensions
  })
  const scope = getCurrentScope()
  scope.setClient(client); client.init()

  const drain = () => {
    for (const p of window.problems?.splice(0) ?? []) {
      if (p.what) scope.captureEvent({ message: p.what, level: 'error', extra: p.detail, fingerprint: [p.what] }) // no stack: the helper is not the fault
      else scope.captureException(p.error)
    }
  }
  drain(); addEventListener('problem', drain)
  dispatchEvent(new Event('monitoring'))
}
