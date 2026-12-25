import { describe, it, expect, beforeEach, inject, vi } from 'vitest'
import { onCleanup } from 'solid-js'
import VisualController from '../src/main.js'
import { Test } from './components.jsx'

// Solid 2 applies signal updates asynchronously, so DOM checks need to wait.
const settle = () => new Promise ( resolve => setTimeout ( resolve, 10 ) )
const $ = selector => document.querySelector ( selector )

function region ( html, content = '' ) {
    html.set ( ({ start, end }) => {
        $('#main').append ( start )
        $('#main').insertAdjacentHTML ( 'beforeend', content )
        $('#main').append ( end )
        return 'app'
    })
}


describe ( 'Rendering and hydration', () => {

    beforeEach ( () => {
        document.body.innerHTML = '<main id="main"></main>'
    })


    it ( 'works with and without "new"', () => {
        expect ( new VisualController ( {} ).list () ).toEqual ( [] )
        expect ( VisualController ( {} ).list () ).toEqual ( [] )
    })

    it ( 'renders data, reacts to updates and events, cleans up on destroy', async () => {
        const cleanup = vi.fn ()
        const App = props => { onCleanup ( cleanup ); return Test ( props ) }
        const html = new VisualController ( {} )
        region ( html )

        const app = await html.publish ( 'app', App, { greeting: 'Hi' })
        expect ( $('#ins').textContent ).toBe ( 'Hi' )

        app.setupText ( 'Changed' )
        app.increment ()
        await settle ()
        expect ( $('#ins').textContent ).toBe ( 'Changed' )
        expect ( $('#count').textContent ).toBe ( 'Count: 1' )
        expect ( app.getCount () ).toBe ( 1 )

        $('#incBtn').click ()
        await settle ()
        expect ( $('#count').textContent ).toBe ( 'Count: 2' )

        html.destroy ( 'app' )
        expect ( cleanup ).toHaveBeenCalledTimes ( 1 )
        expect ( $('#main').innerHTML ).toBe ( '' )
    })

    it ( 'passes shared dependencies to the component', async () => {
        const dependencies = { api: 'shared' }
        const html = new VisualController ( dependencies )
        const received = vi.fn ()
        region ( html )
        await html.publish ( 'app', props => { received ( props.dependencies ); return null })
        expect ( received ).toHaveBeenCalledWith ( dependencies )
    })

    it ( 'hydrates server-rendered content in place', async () => {
        // The state that Solid's hydration script creates on a server-rendered page
        globalThis._$HY = { events: [], completed: new WeakSet (), r: {}, fe () {} }
        const html = new VisualController ( {} )
        region ( html, `<section>${ inject ( 'serverHTML' ) }</section>` )
        const serverNode = $('#ins')
        expect ( serverNode.textContent ).toBe ( 'From server' )

        const app = await html.publish ( 'app', Test, { greeting: 'From server' })
        expect ( $('#ins') ).toBe ( serverNode )
        expect ( document.querySelectorAll ( '#ins' ) ).toHaveLength ( 1 )

        app.setupText ( 'Changed' )
        $('#incBtn').click ()
        await settle ()
        expect ( serverNode.textContent ).toBe ( 'Changed' )
        expect ( $('#count').textContent ).toBe ( 'Count: 1' )
    })
})
