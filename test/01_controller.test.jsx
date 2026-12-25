import { describe, it, expect, beforeEach, vi } from 'vitest'
import askForPromise from 'ask-for-promise'
import VisualController from '../src/main.js'
import { Test, NoUpdates } from './components.jsx'

const resetAll = () => {
    document.body.innerHTML = '<main id="main"></main>'
    let main = document.querySelector('#main')
    if (!main) {
        main = document.createElement('main')
        main.id = 'main'
        document.body.appendChild(main)
    }
    main.innerHTML = ''
}


describe('Visual Controller for Solid — v3 region API', () => {

    let html

    beforeEach(() => {
        resetAll()
        html = new VisualController({})
    })

    it('set registers a region and adds the alias to list()', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        expect(html.list()).toContain('header')
    })

    it('publish mounts an app into a declared alias', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => expect(html.has('header')).toBe(true)
        ]).promise
    })

    it('publish into undeclared alias resolves to false and logs', () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
        return askForPromise.sequence([
            () => html.publish('nope', Test),
            result => {
                expect(result).toBe(false)
                expect(errSpy).toHaveBeenCalled()
                errSpy.mockRestore()
            }
        ]).promise
    })

    it('publish with no component resolves to false and logs', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
        return askForPromise.sequence([
            () => html.publish('header', undefined),
            result => {
                expect(result).toBe(false)
                errSpy.mockRestore()
            }
        ]).promise
    })

    it('republish destroys the first app and mounts the second', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        let app1
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => {
                app1 = html.getApp('header')
                return html.publish('header', Test)
            },
            () => {
                const app2 = html.getApp('header')
                expect(app1).not.toBe(app2)
                expect(html.has('header')).toBe(true)
            }
        ]).promise
    })

    it('destroy empties the range, has() becomes false, alias stays in list()', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => {
                expect(html.has('header')).toBe(true)
                expect(html.destroy('header')).toBe(true)
                expect(html.has('header')).toBe(false)
                expect(html.list()).toContain('header')
            }
        ]).promise
    })

    it('destroy on an unknown alias returns false', () => {
        expect(html.destroy('never-published')).toBe(false)
    })

    it('getApp returns the setupUpdates interface', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => {
                const app = html.getApp('header')
                expect(typeof app).toBe('object')
            }
        ]).promise
    })

    it('getApp on missing alias returns false and logs', () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
        expect(html.getApp('never')).toBe(false)
        expect(errSpy).toHaveBeenCalled()
        errSpy.mockRestore()
    })

    it('supports multiple regions in the same parent', () => {
        const main = document.querySelector('#main')
        html.set(({ start, end }) => { main.append(start, end); return 'header' })
        html.set(({ start, end }) => { main.append(start, end); return 'sidebar' })
        expect(html.list()).toEqual(expect.arrayContaining(['header', 'sidebar']))
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => html.publish('sidebar', Test),
            () => {
                expect(html.has('header')).toBe(true)
                expect(html.has('sidebar')).toBe(true)
            }
        ]).promise
    })

    it('orphaned markers (parent removed) make publish resolve to false', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        document.querySelector('#main').remove()
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
        return askForPromise.sequence([
            () => html.publish('header', Test),
            result => {
                expect(result).toBe(false)
                errSpy.mockRestore()
            }
        ]).promise
    })

    it('reset unmounts all apps and clears list()', () => {
        const main = document.querySelector('#main')
        html.set(({ start, end }) => { main.append(start, end); return 'header' })
        html.set(({ start, end }) => { main.append(start, end); return 'sidebar' })
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => html.publish('sidebar', Test),
            () => {
                expect(html.list().length).toBe(2)
                html.reset()
                expect(html.list().length).toBe(0)
                expect(html.has('header')).toBe(false)
                expect(html.has('sidebar')).toBe(false)
            }
        ]).promise
    })

    it('destroy() with no args destroys every published app and returns the count', () => {
        const main = document.querySelector('#main')
        html.set(({ start, end }) => { main.append(start, end); return 'header' })
        html.set(({ start, end }) => { main.append(start, end); return 'sidebar' })
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => html.publish('sidebar', Test),
            () => {
                const count = html.destroy()
                expect(count).toBe(2)
                expect(html.has('header')).toBe(false)
                expect(html.has('sidebar')).toBe(false)
            }
        ]).promise
    })

    it('isEmpty returns true for an empty region and false after publish', () => {
        html.set(({ start, end }) => {
            document.querySelector('#main').append(start, end)
            return 'header'
        })
        expect(html.isEmpty('header')).toBe(true)
        return askForPromise.sequence([
            () => html.publish('header', Test),
            () => expect(html.isEmpty('header')).toBe(false)
        ]).promise
    })

    it('isEmpty returns undefined and logs for an unknown alias', () => {
        const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
        expect(html.isEmpty('nope')).toBe(undefined)
        expect(errSpy).toHaveBeenCalled()
        errSpy.mockRestore()
    })
})
