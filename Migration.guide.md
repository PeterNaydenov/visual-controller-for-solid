# Migration Guides

## From version 2.x.x to version 3.x.x

Version 3.0.0 moves the library from Solid 1 to **Solid 2**. That is the reason for the new major version. **The controller API is the same**, so your controller code doesn't change.

### Summary

| | 2.x.x | 3.x.x |
| --- | --- | --- |
| Solid version | Solid 1 | Solid 2 |
| Solid packages | `solid-js`, installed with the library | `solid-js` and `@solidjs/web`, installed in your app |
| Vite plugin for your app | `vite-plugin-solid` | `@solidjs/vite-plugin` |
| Controller API | - | No changes |
| Git branch | `2.x` | `main` |

### Do I need to migrate?

Only if your app moves to Solid 2. Apps on Solid 1 should stay on version 2.x:

```bash
npm i @peter.naydenov/visual-controller-for-solid@2
```

### Step 1 - Update the packages

```bash
npm uninstall vite-plugin-solid
npm i @peter.naydenov/visual-controller-for-solid@3 solid-js@2 @solidjs/web@2
npm i -D @solidjs/vite-plugin
```

`solid-js` and `@solidjs/web` are now peer dependencies. The library and your components always use the same copy of Solid.

### Step 2 - Update the Vite config

```js
// Version 2.x.x (old)
import solid from 'vite-plugin-solid'

// Version 3.x.x (new)
import solid from '@solidjs/vite-plugin'
```

### Step 3 - Update your components to Solid 2

Solid 2 has its own breaking changes. Follow the official guide: [Migrating from Solid 1](https://docs.solidjs.com/migration/from-solid-1).

The props that the controller passes to a component are the same: `dependencies`, `data` and `setupUpdates`.

### What stays the same

```js
// Works in version 2.x.x and in version 3.x.x
import VisualController from '@peter.naydenov/visual-controller-for-solid'

const html = new VisualController ({ /* shared dependencies */ })

html.set ( ({ start, end }) => {
        document.querySelector ( '#main' ).append ( start, end )
        return 'header'
    })
html.publish ( 'header', HeaderApp, { greeting: 'Hi!' })
```

No changes in any of the methods:
- `html.set()`
- `html.publish()`
- `html.destroy()`
- `html.has()`
- `html.getApp()`
- `html.isEmpty()`
- `html.list()`
- `html.reset()`

### Differences that come from Solid 2

**Signal updates are applied slightly later.** A value that you read right after a change can still be the old one. Call Solid's `flush` if you need the new value immediately:

```js
import { flush } from 'solid-js'

const app = html.getApp ( 'header' )
app.increment ()
app.getCount ()   // Solid 1: 1, Solid 2: 0

flush ()
app.getCount ()   // Solid 2: 1
```

**Hydration of several regions.** Solid 2 ends hydration for the whole page soon after the first hydrated app. Publish all server-rendered regions together, without waiting for each one:

```js
html.publish ( 'header', HeaderApp )
html.publish ( 'sidebar', SidebarApp )
```

A region published later still works, but it is rendered again instead of reusing the server's elements.
