import type { NextConfig } from 'next'

// Every page is plain files: nothing to run on a server, nothing to attack there.
const config: NextConfig = {
  output: 'export', trailingSlash: true, agentRules: false,
  // Set by Vercel for each published version. Sentry uses it to say which change broke something.
  env: { NEXT_PUBLIC_RELEASE: process.env.VERCEL_GIT_COMMIT_SHA ?? '' },
  // Lets Sentry show our real code in an error instead of the squeezed version. Browsers do not download these.
  productionBrowserSourceMaps: true,
}
export default config
