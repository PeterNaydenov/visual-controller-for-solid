# Visual Controller for Solid (@peter.naydenov/visual-controller-for-solid)

![version](https://img.shields.io/github/package-json/v/PeterNaydenov/visual-controller-for-solid)
![license](https://img.shields.io/github/license/PeterNaydenov/visual-controller-for-solid)

Run multiple Solid applications on the same page from a single controller. Each app gets its own region defined by invisible markers — no DOM ids, wrapper elements, or `getElementById` calls.

## Install

```bash
npm i @peter.naydenov/visual-controller-for-solid
```

| Your app uses | Install | Git branch |
| --- | --- | --- |
| Solid 2 | `@peter.naydenov/visual-controller-for-solid` (3.x) | `main` |
| Solid 1 | `@peter.naydenov/visual-controller-for-solid@2` (2.x) | `2.x` |

The API is the same in both versions. Version 3.x needs `solid-js` and `@solidjs/web` in your app. Moving from 2.x? See the [Migration guide](./Migration.guide.md).

## Quick start

```js
import VisualController from '@peter.naydenov/visual-controller-for-solid'
import HeaderApp from './header.jsx'
import SidebarApp from './sidebar.jsx'

const html = new VisualController({ /* shared dependencies */ })

html.set(({ start, end }) => {
    document.querySelector('#main').append(start, end)
    return 'header'
})

html.set(({ start, end }) => {
    document.querySelector('#main').append(start, end)
    return 'sidebar'
})

html.publish('header', HeaderApp, { greeting: 'Hi!' })
html.publish('sidebar', SidebarApp, { title: 'Items' })
```

```html
<main id="main">
    <h2>Static page heading</h2>
    <!-- regions are placed by the JS above; no app wrapper elements are needed. -->
</main>
```

The callback return value becomes the region alias. Multiple regions can share one parent. Publishing an alias that already has an app destroys the old app and mounts the new one in the same region.

> **Region-based API (since 2.0).** The previous container-id-based API is no longer used.

## Component integration

Components receive shared dependencies, input data, and `setupUpdates` through their props. Use `setupUpdates` to expose controls to the host page.

```jsx
import { createSignal } from 'solid-js'

function HeaderApp (props) {
  const { data, setupUpdates } = props
  const [message, setMessage] = createSignal(data.greeting || 'Hello')
  const [count, setCount] = createSignal(0)

  function changeMessage (value) {
    setMessage(value)
  }

  function increment () {
    setCount(value => value + 1)
  }

  setupUpdates({
    changeMessage,
    increment,
    getCount: () => count()
  })

  return (
    <div>
      <h2>{message()}</h2>
      <p>Count: {count()}</p>
      <button onClick={increment}>Increment</button>
    </div>
  )
}
```

Call exposed controls through the region alias:

```js
const app = html.getApp('header')
if (app) {
    app.changeMessage('New message content')
    app.increment()
}
```

> **Solid 2 applies signal updates slightly later than Solid 1.** If you call `app.increment()` and then `app.getCount()` right away, you still get the old value until Solid applies the update.

## API

```js
  set     : 'Define a region by placing markers in the DOM'
, publish : 'Mount a Solid app into a region by alias'
, destroy : 'Unmount apps while keeping the region markers'
, getApp  : 'Return the setupUpdates interface for a published app'
, has     : 'Check whether an app is published in a region'
, isEmpty : 'Check whether a region contains no app content'
, list    : 'Return every alias registered via set'
, reset   : 'Unmount all apps, clear state, and remove markers'
```

### `html.set(fn, ...args)`

Defines a region. The callback receives `{ start, end }` marker nodes and must attach both to the DOM. Its return value is the alias.

```js
html.set(({ start, end }, locale) => {
    document.querySelector('#main').append(start, end)
    return `header-${locale}`
}, 'en')
```

### `html.publish(alias, component, data?, extraParams?)`

Mounts a Solid component into a registered region. `data` is passed to the component as `props.data`; shared dependencies are available as `props.dependencies`. The method returns a promise resolving to the object registered with `setupUpdates`, or `false` on error.

```js
html.publish('header', HeaderApp)
html.publish('header', HeaderApp, { greeting: 'Hi!' })
```

To continue when several apps are ready, use [ask-for-promise](https://github.com/PeterNaydenov/ask-for-promise):

```js
import askForPromise from 'ask-for-promise'

askForPromise.all([
    html.publish('header', HeaderApp),
    html.publish('sidebar', SidebarApp)
]).onComplete(([header, sidebar]) => {
    // both apps are published
})
```

If the region already contains server-rendered content, `publish` hydrates it. To hydrate several regions, publish them together, without waiting for each one. Solid 2 ends hydration for the whole page soon after the first one, and a region published later is rendered again instead of reusing the server's elements.

### `html.destroy(target?)`

Unmounts published apps and empties their ranges while keeping the markers.

```js
html.destroy('header')              // true / false
html.destroy()                      // number of apps destroyed
html.destroy(['header', 'sidebar']) // number actually destroyed
```

### `html.getApp(alias)`

Returns the control object provided through `setupUpdates`, or `false` when no app is published for the alias.

### `html.has(alias)`

Returns `true` when an app is currently published in the region, otherwise `false`.

### `html.isEmpty(alias)`

Returns whether the region contains no mounted app content. It returns `undefined` for an unknown alias.

### `html.list()`

Returns every alias registered through `set`, whether or not an app is currently published.

```js
html.list() // ['header', 'sidebar']
```

### `html.reset()`

Unmounts all apps, clears internal state, removes all markers, and unregisters all aliases. Regions must be created again with `set()` before publishing.

```js
html.reset()
```

## Other framework versions

- [Vue 3](https://github.com/PeterNaydenov/visual-controller-for-vue3)
- [React](https://github.com/PeterNaydenov/visual-controller-for-react)
- [Svelte 5](https://github.com/PeterNaydenov/visual-controller-for-svelte5)
- [Lit](https://github.com/PeterNaydenov/visual-controller-for-lit)
- [Vue 2](https://github.com/PeterNaydenov/visual-controller-for-vue)
- [Svelte 3 and 4](https://github.com/PeterNaydenov/visual-controller-for-svelte3)


### Type declarations

The package ships TypeScript declarations. They are generated from the JSDoc in `src/main.js`, so the docs and the types cannot drift apart.

```bash
npm run types    # regenerate dist/main.d.ts + dist/index.d.ts from the JSDoc
```

What lands in `dist/`:

| File | What it is |
| --- | --- |
| `dist/main.d.ts` | The instance types (`VisualControllerInstance`, `SetCallback`, `SetupUpdates`), generated from the JSDoc. |
| `dist/index.d.ts` | The public entry — re-exports those types and declares the default export. |
| `dist/main.d.cts` / `dist/index.d.cts` | The same declarations in CommonJS form, for `require()`. |

Two details are worth knowing if you touch this pipeline:

- **The package is dual-mode** (ESM + CommonJS), so the `exports` map in `package.json` points each condition at its own declaration file. Without the `types` conditions, TypeScript ignores the top-level `"types"` field and consumers get `TS2307: Cannot find module`.
- **`src/index.ts` exists because of `new`.** The README, the demo and the tests all use `new VisualController({ ... })`, but TypeScript's declaration emit for a JSDoc function is always `declare function X(...)` — a call signature with no construct signature — and a JSDoc type literal cannot express `new (...)` either. Left alone, `new VisualController()` fails with `TS7009: 'new' expression, whose target lacks a construct signature`. So `src/index.ts` declares the default export with *both* a call signature and a construct signature. Both forms work at runtime too — `VisualController` returns the instance object, and a constructor returning an object hands that object back.

`SetupUpdates` is typed as `Record<string, any>`, so `html.getApp('header').changeMessage('...')` type-checks without a cast — the component decides which methods it exposes.

## Links

- [History of changes](https://github.com/PeterNaydenov/visual-controller-for-solid/blob/master/Changelog.md)
- [Migration guide](./Migration.guide.md) — 2.x → 3.x
- [License](https://github.com/PeterNaydenov/visual-controller-for-solid/blob/master/LICENSE)

## Credits

`visual-controller-for-solid` is created and supported by Peter Naydenov.

## License

`visual-controller-for-solid` is released under the [MIT license](https://github.com/PeterNaydenov/visual-controller-for-solid/blob/master/LICENSE).
