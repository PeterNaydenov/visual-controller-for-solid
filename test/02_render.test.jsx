import { describe, it, expect, beforeEach, inject, vi } from 'vitest'
import { onCleanup, sharedConfig } from 'solid-js'
import askForPromise from 'ask-for-promise'
import VisualController from '../src/main.js'
import { Test } from './components.jsx'

// Lets pending updates reach the DOM.
const settle = () => {
    const task = askForPromise ()
    setTimeout ( () => task.done (), 10 )
    return task.promise
}
const $ = selector => document.querySelector ( selector )

function region ( html, content = '', alias = 'app' ) {
    html.set ( ({ start, end }) => {
        $('#main').append ( start )
        $('#main').insertAdjacentHTML ( 'beforeend', content )
        $('#main').append ( end )
        return alias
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

    it ( 'renders data, reacts to updates and events, cleans up on destroy', () => {
        const cleanup = vi.fn ()
        const App = props => { onCleanup ( cleanup ); return Test ( props ) }
        const html = new VisualController ( {} )
        region ( html )

        return askForPromise.sequence ([
            () => html.publish ( 'app', App, { greeting: 'Hi' }),
            app => {
                expect ( $('#ins').textContent ).toBe ( 'Hi' )
                app.setupText ( 'Changed' )
                app.increment ()
                return settle ()
            },
            app => {
                expect ( $('#ins').textContent ).toBe ( 'Changed' )
                expect ( $('#count').textContent ).toBe ( 'Count: 1' )
                expect ( app.getCount () ).toBe ( 1 )
                $('#incBtn').click ()
                return settle ()
            },
            () => {
                expect ( $('#count').textContent ).toBe ( 'Count: 2' )
                html.destroy ( 'app' )
                expect ( cleanup ).toHaveBeenCalledTimes ( 1 )
                expect ( $('#main').innerHTML ).toBe ( '' )
            }
        ]).promise
    })

    it ( 'passes shared dependencies to the component', () => {
        const dependencies = { api: 'shared' }
        const html = new VisualController ( dependencies )
        const received = vi.fn ()
        region ( html )
        return askForPromise.sequence ([
            () => html.publish ( 'app', props => { received ( props.dependencies ); return null }),
            () => expect ( received ).toHaveBeenCalledWith ( dependencies )
        ]).promise
    })

    describe ( 'hydration of server-rendered content', () => {

        const server = inject ( 'serverHTML' )

        beforeEach ( () => {
            // The state that Solid's hydration script creates on a server-rendered page
            globalThis._$HY = { events: [], completed: new WeakSet (), r: {}, fe () {} }
            // Solid 1 ends hydration for the whole page on the first click
            sharedConfig.done = false
        })

        it.each ([
              [ 'inside a container element', `<section>${ server }</section>` ]
            , [ 'directly between the markers', server ]
            , [ 'directly between the markers, with whitespace', `\n  ${ server }\n` ]
            , [ 'inside a container element, with whitespace', `\n  <section>${ server }</section>\n` ]
        ]) ( 'hydrates in place: %s', ( _, content ) => {
            const html = new VisualController ( {} )
            region ( html, content )
            const serverNode = $('#ins')
            const start = $('#main').firstChild
            const end = $('#main').lastChild
            expect ( serverNode.textContent ).toBe ( 'From server' )

            return askForPromise.sequence ([
                () => html.publish ( 'app', Test, { greeting: 'From server' }),
                app => {
                    expect ( $('#ins') ).toBe ( serverNode )
                    expect ( document.querySelectorAll ( '#ins' ) ).toHaveLength ( 1 )
                    app.setupText ( 'Changed' )
                    $('#incBtn').click ()
                    return settle ()
                },
                () => {
                    expect ( $('#ins') ).toBe ( serverNode )
                    expect ( serverNode.textContent ).toBe ( 'Changed' )
                    expect ( $('#count').textContent ).toBe ( 'Count: 1' )

                    expect ( html.destroy ( 'app' ) ).toBe ( true )
                    expect ( $('#main').children ).toHaveLength ( 0 )
                    expect ( html.isEmpty ( 'app' ) ).toBe ( true )
                    expect ( $('#main').firstChild ).toBe ( start )
                    expect ( $('#main').lastChild ).toBe ( end )
                    return html.publish ( 'app', Test, { greeting: 'Again' })
                },
                () => expect ( $('#ins').textContent ).toBe ( 'Again' )
            ]).promise
        })

        it ( 'hydrates two regions of the same page', () => {
            const html = new VisualController ( {} )
            region ( html, server, 'one' )
            region ( html, server, 'two' )
            const nodes = [ ...document.querySelectorAll ( '#ins' ) ]
            const publishBoth = () => askForPromise.all ([
                () => html.publish ( 'one', Test, { greeting: 'From server' }),
                () => html.publish ( 'two', Test, { greeting: 'From server' })
            ]).promise

            return askForPromise.sequence ([
                publishBoth,
                ([ one, two ]) => {
                    one.setupText ( 'First' )
                    two.setupText ( 'Second' )
                    return settle ()
                },
                () => {
                    const current = [ ...document.querySelectorAll ( '#ins' ) ]
                    expect ( current ).toHaveLength ( 2 )
                    current.forEach ( ( node, i ) => expect ( node ).toBe ( nodes[i] ) )
                    expect ( nodes.map ( n => n.textContent ) ).toEqual ( [ 'First', 'Second' ] )
                }
            ]).promise
        })

        it ( 'shows a region that is published after hydration of the page has ended', () => {
            const html = new VisualController ( {} )
            region ( html, server, 'one' )
            region ( html, server, 'two' )
            return askForPromise.sequence ([
                () => html.publish ( 'one', Test, { greeting: 'From server' }),
                () => {
                    $('#incBtn').click ()
                    return settle ()
                },
                () => html.publish ( 'two', Test, { greeting: 'From server' }),
                ( one, _, two ) => {
                    two.setupText ( 'Second' )
                    return settle ()
                },
                () => {
                    const texts = [ ...document.querySelectorAll ( '#ins' ) ].map ( n => n.textContent )
                    expect ( texts ).toEqual ( [ 'From server', 'Second' ] )
                }
            ]).promise
        })
    })
})
