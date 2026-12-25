import { renderToString } from 'solid-js/web'
import { Test } from './components.jsx'

export function serverHTML () {
  const props = { dependencies: {}, data: { greeting: 'From server' }, setupUpdates: () => {} }
  return renderToString ( () => Test ( props ) )
}
