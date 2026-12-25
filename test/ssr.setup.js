/**
 *  Renders the test component on the server and hands the HTML to the
 *  hydration test.
 */
import { resolve } from 'node:path'
import { createServer } from 'vite'
import solid from '@solidjs/vite-plugin'

export default async function setup ( project ) {
  const server = await createServer ({
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [ solid ({ ssr: true }) ]
  })
  try {
    const { serverHTML } = await server.ssrLoadModule ( resolve ( import.meta.dirname, 'ssr.entry.jsx' ) )
    project.provide ( 'serverHTML', serverHTML () )
  } finally {
    await server.close ()
  }
}
