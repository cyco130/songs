# Friction: Rakkas to Bartok Pages 0.1.0, with Preact

Notes from porting this app: 47 pages, all client-rendered, deployed as static files.

- **Versions:** `bartokjs`, `@bartokjs/pages`, and `@bartokjs/preact` 0.1.0, Preact 11.3.0, Vite 8.4.5, Node 26.13.1.
- **Sources used:** the three packages' readmes, `llms.txt`, `examples/pages-node`, and the published `.d.ts` files. The framework's source wasn't read. "Tested" means that it was built and run in a scratch copy of this app.

The most serious items come first in each section. **Bug** means that the framework should behave differently, **Missing** and **Wrong** are about the docs, **Guess** is something I had to try, and **Error** is about an error message.

## The five known thin spots

### 1. Prerendering takes a list, and doesn't follow links

`vite.config.ts` imports the two song modules and builds the list from them, so a new song is included by itself. A new page isn't: Nothing warns when a page without parameters is missing from `prerender`. On a static host, that page is a 404 when it's opened by its URL, and works when it's opened by a link, which hides the mistake.

**Wanted:** a warning for a page without parameters that isn't in the list, or `prerender: "static"` for all of them. For pages with parameters, a `prerenderPaths()` export next to the page.

### 2. An app with no server at run time

- **Bug: a catch-all page that responds with 200 breaks prerendering.** The build also requests each page's data. For a page without server data, no route has that URL, so the app's own catch-all page responds, under the reserved `/_app`. With a client-rendered catch-all, that's a shell with the status 200, and the build fails:

  ```
  prerender: the server did not answer with a page for
    /_app/data/data.json (the data of /): the content type is text/html;charset=UTF-8
    /_app/data/folkus/data.json (the data of /folkus): the content type is text/html;charset=UTF-8
  ```

  followed by a line for every other page. The readme says "A page without server data has no data file." The generated routes even have `data: false` for these pages, so the build could know not to ask. The example app avoids the problem only because its catch-all's `serverLoad` sets a 404.

  My workaround is a more specific route in `src/entry.server.ts`: `.get("/_app/data{+path}", () => empty({ status: 404 }))`.

- **Error:** the message above names URLs that I never wrote, and neither the cause (the catch-all page matched) nor a fix.
- **Missing:** nothing says that a static app is possible. I had to infer it: a server entry is still required, only the build runs it, `staticFiles()` isn't needed, and `dist/client` is the complete site. The Cloudflare section is only about Workers, and Cloudflare Pages isn't mentioned.
- **Missing:** `dist/client/.vite/manifest.json` is in the directory that gets deployed, so it's public. It's harmless here, but the readme doesn't mention it.

**Wanted:** a "Static sites" section, and an option such as `pages({ static: true })` that needs no server entry for the build and rejects a page with something that needs a server.

### 3. An unknown URL on a static host

Without a `404.html`, Cloudflare Pages sends `index.html` with a 200 for every unknown path. The old app relied on that for all its pages except the home page. Now the build writes `404.html`, and unknown URLs get a real 404.

- **Missing:** the readme never mentions `404.html`. I got it by adding `"/404"` to `prerender`, a path that only the catch-all page matches.
- **Bug: the documented kind of not-found page can't be prerendered.** With the example's `loaded({}, { status: 404 })`, the build fails with `/404: status 404` (tested), as the readme says: "A response that isn't an HTML document with the status 200 fails the build". So the page has to claim a 200 to become `404.html`, and a catch-all with a 200 is what triggers the bug in item 2.
- **Guess:** whether the browser would show the right page when `404.html`, which was rendered for `/404`, is served at another URL. It does: `/songs/nope` shows the song page's own "Song not found". The readme says "The browser finds the page by its path", but the comment on `start()` says "The page is the one that the payload names, and not the one that the path matches". Both are true, for different documents, and neither place says so clearly.
- **Without a catch-all page** (tested with a page at `/404` only), an unknown URL shows an unstyled "404 Not found." and no link. The document's title still comes from the page that isn't shown.

**Wanted:** `prerender: { notFound: true }`, which writes `404.html` and expects the status 404.

### 4. `?set=raki`, and one file per path

All pages have `mode: () => "client"`, as they had `renderingMode: "client"` in Rakkas. The file is a shell, and `clientLoad` reads the query string in the browser. Every song has its own file, and a song opens with and without `?set=`.

- **Wrong for client-rendered pages: the type of the props.** The readme says "A client-rendered page […] has the `clientLoad`'s data from its first render, because there's nothing to hydrate." The generated type doesn't know the mode, and has the server's empty data in it too:

  ```
  Property 'song' does not exist on type '{} | { set: string; song: Song | undefined; }'.
  ```

  I used the readme's pattern for optional data (`"song" in props`), in the component and in `head`. For this page, it checks for a case that can't happen.

- **Missing: what a prerendered, hydrated page does with a query string.** The alternative was to prerender the charts themselves. Tested: with `clientLoad` alone, the file has "Song not found" as its content and its title, because `clientLoad` doesn't run on the server. The script then corrects it. The build reports nothing, and a crawler or a slow phone gets the wrong page. The "Prerendering pages" section should say that a file is the same for every query string, and that a page that reads one needs `"client"` mode or a `clientLoad`.
- **Error, a good one:** `"/songs/zalim?set=raki" is not a valid page path: a path must begin with a slash, and have no query string and no hash`. The readme doesn't state this rule.

### 5. `<Head>` and `<ResponseHeaders>`

- `<Head title>` became the `head` export. This was easy, and the Preact readme says where to look.
- **`head` functions aren't in a shell**, which the readme does say. So a song's file has the title "Songs" until the script runs, as in the old app. But `(props, { url, params })` could be called for a shell when the function only needs `params`.
- `<ResponseHeaders status={404}>` has no equivalent for a static or client-rendered page, so I removed it. It never affected the static site. The status now comes from the host: A song that doesn't exist has no file.

## Prefetching and offline use

This is the property that the app depends on, and the docs say the least about it.

- **Missing: the values of `prefetch`.** The Preact readme says "when the page's modules are prefetched, before a click. The default is `"hover"`", and lists no other value for `Link`. It does list three for `LinkContainer` (`"hover"`, `"tap"`, or `"never"`), which suggests that `"eager"` doesn't exist. It does, along with `"viewport"` and `"idle"`, but only the `.d.ts` files say so.
- **Missing: what prefetching guarantees.** Nothing says whether a prefetched page opens without a network, or whether it depends on the HTTP cache. I had to test it. It works in Chromium, Firefox, and WebKit, even with `cache-control: no-store`. That's worth promising in the readme.
- **Bug: a link that can't load its page destroys the app.** When the network is off and the page's modules aren't loaded, a click ends at the browser's own error page, and the page that was open is gone. A refetch is documented to do better ("no response at all (the network is down), leaves the page as it is"), and a navigation should too. My first version had this problem with "Back to songs", on a song that was opened directly. That worked offline in the old app, so it was a regression. It's fixed with `prefetch="eager"` on those links.
- **Missing: the default of `preload`**, and whether it calls `clientLoad` or only requests the server's data.

## Setup

- **Missing: `allowImportingTsExtensions`.** The readme says that `tsconfig.json` needs `"@bartokjs/pages/env"` in its `types`, and nothing else. But its own snippets import `./routes.gen.ts`, which TypeScript rejects without that option: `TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.` That option needs `noEmit` or a similar one. Only the example's `tsconfig.json` has them.
- **Missing: Preact's tsconfig.** Neither readme says that an app needs `"jsxImportSource": "preact"`.
- **Wrong: the install commands in the Preact readme leave out `vavite`.** Its `npm install -D vite @preact/preset-vite` looks complete, and has nothing that runs the server entry in development. The Pages readme has vavite, in commands that are for React.
- **Missing: a Preact example.** All four example apps are React.
- **Chicken and egg:** before the first build, `tsc` reports the missing `routes.gen.ts`, and then an implicit `any` for everything that depends on it. The readme says to commit the generated files, but not that the first step is to run Vite once.
- **Missing: the generated files and Prettier.** They have `/* eslint-disable */`, but `prettier --check` fails on both. I added a `.prettierignore`.
- **Missing: the rule for a page's exports.** The only sentence about it is in "Server forms": "The exports of a level have fixed names." It belongs in "Exports". `folkus.page.tsx` exported its songs, and the build rejected it.
- **Unclear: where `mode` goes.** "Rendering modes" shows `fsRoutes({ mode })`, but an app that follows "Setup" never calls `fsRoutes()`. `pages({ mode })` is what it needs, and that's only mentioned at the end of "Vite config defaults".

## Error messages

- **Punctuation:** ``a page cannot export `songs` What it can export: default, Boundary, …`` is missing a period or a colon after the name. The message is otherwise exactly right.
- **Very good:** `Invalid route pattern "/_app/data/{+path}": {+path} stands for the slash before it too, so the pattern has none there; write "/_app/data{+path}"`. It had the fix in it.
- **Very good:** when the built server fails to start, the prerender error includes the command and everything that the server wrote.

## The docs, as an installed package

- **Wrong: dead links in `node_modules/@bartokjs/pages/readme.md`.** Links to `../bartokjs`, `../bartokjs/docs/fastly-compute.md`, `../react`, `../../examples/…`, `../../playgrounds/preact`, and `src/readme.md` assume the repository's folders. `src` isn't published at all, and the Preact readme links to its own `src/readme.md` too.
- **Unclear: `llms.txt` lists Bartok Pages under "Optional"**, with a GitHub URL. An agent that starts there isn't told that the installed package has the readme.

## Not the framework's fault

- `pnpm test` already failed on `main`: one type error (the key "A - phrygian on C#") and three ESLint parsing errors. Both kinds are fixed here.
- Vite 8 is required, so Vitest went from 1 to 5. Vite's own message suggested replacing `vite-tsconfig-paths` with `resolve.tsconfigPaths`.
