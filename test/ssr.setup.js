/**
 *  Renders the test component on the server and hands the HTML to the
 *  hydration test.
 */
import { resolve } from 'node:path'
import { createServer } from 'vite'
import askForPromise from 'ask-for-promise'
import solid from '@solidjs/vite-plugin'

export default function setup ( project ) {
  const task = askForPromise ()
  const entry = resolve ( import.meta.dirname, 'ssr.entry.jsx' )

  createServer ({
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [ solid ({ ssr: true }) ]
  })
  .then ( server => askForPromise.sequence ([
              () => server.ssrLoadModule ( entry ),
              ({ serverHTML }) => project.provide ( 'serverHTML', serverHTML () )
          ])
          .promise
          .finally ( () => server.close () )
      )
  .then ( () => task.done (), task.cancel )

  return task.promise
}
