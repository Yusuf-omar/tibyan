import type { NextConfig } from 'next'

// Every page is plain files: nothing to run on a server, nothing to attack there.
const config: NextConfig = { output: 'export', trailingSlash: true, agentRules: false }
export default config
