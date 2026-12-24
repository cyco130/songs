# Friction: Rakkas to Bartok Pages 0.1.0, with Preact

Notes from porting this app: 47 pages, all client-rendered, deployed as static files.

- **Versions:** `bartokjs`, `@bartokjs/pages`, and `@bartokjs/preact` 0.1.0, Preact 11.3.0, Vite 8.4.5, Node 26.13.1.
  - Updated for 0.1.1 of all three packages. Each item has a line that begins with "0.1.1:". The text above that line is about 0.1.0.
  - Updated for 0.4.0 of all three packages, with lines that begin with "0.4.0:". They're only on the items that were still open with 0.1.1, or that changed again.
- **The app is a single-page app since 0.4.0** (`pages({ spa: true })`). The items about prerendering, static hosts, and shells were tested with 0.4.0 in scratch copies of the app from before that change.
- **Sources used:** the three packages' readmes, `llms.txt`, `examples/pages-node`, and the published `.d.ts` files. The framework's source wasn't read. "Tested" means that it was built and run in a scratch copy of this app.

The most serious items come first in each section. **Bug** means that the framework should behave differently, **Missing** and **Wrong** are about the docs, **Guess** is something I had to try, and **Error** is about an error message.

## Found with 0.4.0

All of these are about single-page apps. The mode itself was easy to adopt: No page had to change, the server entry, vavite, and the list of paths are gone, and all 91 page loads that were compared are the same as before, in markup, title, and pixels.

- **Bug, or at least missing from the docs: the built `index.html` loads the app in a chain.** It has the browser entry's script and nothing else: no `modulepreload`, and no style sheet, because the root layout imports the CSS. The browser gets the entry first, and only then requests the page's modules and the CSS. A prerendered shell links them all. Tested in Chromium with a simulated network, the first visit to a song, median of three:

  |                                     | 400 ms, 400 kbit/s | 150 ms, 1.6 Mbit/s |
  | ----------------------------------- | ------------------ | ------------------ |
  | Prerendered shells                  | 2.64 s             | 0.79 s             |
  | `spa: true`                         | 3.05 s             | 0.94 s             |
  | `spa: true`, `codeSplitting: false` | 2.65 s             | 0.80 s             |

  One file can't know the page, but it could link the root layout's modules and CSS, which every page needs. "Single-page apps" doesn't mention the cost. This app sets `build.rolldownOptions.output.codeSplitting` to `false`, which suits it because all of its JavaScript is 23 kB gzipped. The section could suggest that for a small app.

- **Wrong for a single-page app: a new build ID in every build.** Two builds of the same source give the script two different names, because the generated ID is in it. So every deploy makes every visitor download the script again. Tested: the scripts of two builds differ only in the ID, and with `buildId: "x"` the name stays the same. The ID is there because "the server and the client must share" it, and this app has no server. Without one, the ID could be a constant. Only the comment on `buildId` in the `.d.ts` file explains the option. The readme mentions the build ID once, in a sentence about `ssr.noExternal`.
- **Missing: Cloudflare Pages.** "The host must send `index.html` for every path that has no file" is followed by what to do on Cloudflare Workers and on Netlify. "Static sites" names Cloudflare Pages, and this section doesn't. It needs no configuration, as long as the site has no `404.html`. Tested with `wrangler pages dev`, not with a deployment.
- **Very good:** the error for a page that needs a server. It names the file, the export, the reason, and the fix: ``src/routes/[...notFound].page.tsx exports `serverLoad`, which `spa` does not support: a single-page app has no server. Load the level's data in `clientLoad` instead``

## Found with 0.1.1

- **Wrong for client-rendered pages: `notFound: "/not-found"`.** "Static sites" says: "Add a catch-all page at the root, `[...notFound].page.tsx`, to respond at that path, or name a page's path with `notFound: "/not-found"`." With client-rendered pages, the second way builds without a warning and doesn't work. The shell renders the page that matches the URL, and at `/nope` that isn't `/not-found`. Tested: the visitor gets the renderer's plain "404 Not found.", under the title "Not found - Songs". The readme's later point about shells explains it, but doesn't say that a client-rendered app needs the catch-all page. The build could reject this combination.
  - 0.4.0: unchanged. Tested: the build succeeds, and `/nope` shows "404 Not found." under the title "Not found - Songs".
- **Missing: a warning for a client-rendered catch-all page with a `serverLoad`.** "Static sites" says that such a page "must have nothing on the server in any of its levels". Tested: the build succeeds anyway, the browser requests `/_app/data/nope/data.json`, gets a 404, and shows the plain "404 Not found." The build knows the mode, the `serverLoad`, and `notFound: true`, so it could report this.
  - 0.4.0: unchanged. Tested: the build reports nothing, and the browser gets a 404 for `/_app/data/nope/data.json`. With `spa: true`, the same page fails the build, with the good message above.
- **Error: `notFound: true` without a catch-all page.** The build fails, which is right, but the message doesn't say what to do:

  ```
  prerender: the server did not answer with a page for
    /404 (the not-found page): the content type is nothing
  ```

  The cause is that no page matches `/404`. "No page of the app matches `/404`; add `[...notFound].page.tsx`" would say so.
  - 0.4.0: unchanged. Tested: the same message.

- **Missing: the TypeScript version that the new `tsconfig.json` block is for.** "The app's `tsconfig.json` needs these options" reads as the complete list. Tested with those options and `jsxImportSource`: TypeScript 5.5.4, which this app had then, reports 94 errors, some of them from the app's own `src/…` imports. The first ones that aren't include `TS2307: Cannot find module 'bartokjs' or its corresponding type declarations.` It also needs `module` and `moduleResolution: "bundler"`, and a newer `target`. TypeScript 6.0.3 accepts the options as they are, because its defaults are different.
  - 0.4.0: unchanged. Checked by reading it: the same options, and no version.
- **Missing: `skipLibCheck` for Preact.** Tested with TypeScript 6.0.3 and the same options: the types of `@preact/preset-vite` fail, because they import `@babel/core`, which has no types here: "Could not find a declaration file for module '@babel/core'." The example's `tsconfig.json` has `skipLibCheck`, and neither readme mentions it for this.
  - 0.4.0: unchanged. Tested: the same error. The Preact readme mentions `skipLibCheck` only for the types of `@preact/compat`.

## The five known thin spots

### 1. Prerendering takes a list, and doesn't follow links

`vite.config.ts` imports the two song modules and builds the list from them, so a new song is included by itself. A new page isn't: Nothing warns when a page without parameters is missing from `prerender`. On a static host, that page is a 404 when it's opened by its URL, and works when it's opened by a link, which hides the mistake.

**Wanted:** a warning for a page without parameters that isn't in the list, or `prerender: "static"` for all of them. For pages with parameters, a `prerenderPaths()` export next to the page.

0.1.1: documented now, and the behaviour is unchanged. "Static sites" says that every page must be in `paths`, and that the check is "Not available yet". Tested: without `/raki` in the list, the build succeeds with no warning.

0.4.0: unchanged for prerendered pages: the check is still "Not available yet", and the build without `/raki` still succeeds with no warning (tested). It can't happen in a single-page app, which has no list, so this app no longer has the problem.

### 2. An app with no server at run time

- **Bug: a catch-all page that responds with 200 breaks prerendering.** The build also requests each page's data. For a page without server data, no route has that URL, so the app's own catch-all page responds, under the reserved `/_app`. With a client-rendered catch-all, that's a shell with the status 200, and the build fails:

  ```
  prerender: the server did not answer with a page for
    /_app/data/data.json (the data of /): the content type is text/html;charset=UTF-8
    /_app/data/folkus/data.json (the data of /folkus): the content type is text/html;charset=UTF-8
  ```

  followed by a line for every other page. The readme says "A page without server data has no data file." The generated routes even have `data: false` for these pages, so the build could know not to ask. The example app avoids the problem only because its catch-all's `serverLoad` sets a 404.

  My workaround is a more specific route in `src/entry.server.ts`: `.get("/_app/data{+path}", () => empty({ status: 404 }))`.

  - 0.1.1: fixed. Tested: without the workaround route, the build writes all 48 files, and the built server answers `/_app/data/…` and `/_app/fn/…` with an empty 404 for GET, HEAD, POST, and DELETE.

- **Error:** the message above names URLs that I never wrote, and neither the cause (the catch-all page matched) nor a fix.
  - 0.1.1: fixed with the bug. The build has no reason to print it any more.
- **Missing:** nothing says that a static app is possible. I had to infer it: a server entry is still required, only the build runs it, `staticFiles()` isn't needed, and `dist/client` is the complete site. The Cloudflare section is only about Workers, and Cloudflare Pages isn't mentioned.
  - 0.1.1: documented now, in "Static sites". Checked by reading it. It confirms all that I had inferred, and names Cloudflare Pages.
- **Missing:** `dist/client/.vite/manifest.json` is in the directory that gets deployed, so it's public. It's harmless here, but the readme doesn't mention it.
  - 0.1.1: documented now, and the file is still written. The readme says that the site doesn't request it. Tested: no page did.
  - 0.4.0: fixed. Tested: the build no longer leaves it in `dist/client`. "Vite config defaults" says so, and why.

**Wanted:** a "Static sites" section, and an option such as `pages({ static: true })` that needs no server entry for the build and rejects a page with something that needs a server.

0.1.1: documented now. The section exists, and `notFound` covers part of the option. "A build that needs no server entry" is listed as not available yet.

0.4.0: fixed, with `spa: true`. It needs no server entry and no vavite, and it rejects what needs a server. Prerendered pages still need the server entry.

### 3. An unknown URL on a static host

Without a `404.html`, Cloudflare Pages sends `index.html` with a 200 for every unknown path. The old app relied on that for all its pages except the home page. Now the build writes `404.html`, and unknown URLs get a real 404.

- **Missing:** the readme never mentions `404.html`. I got it by adding `"/404"` to `prerender`, a path that only the catch-all page matches.
  - 0.1.1: fixed, with `notFound: true`. Tested: it writes the same page as before, and `"/404"` is gone from the list.
- **Bug: the documented kind of not-found page can't be prerendered.** With the example's `loaded({}, { status: 404 })`, the build fails with `/404: status 404` (tested), as the readme says: "A response that isn't an HTML document with the status 200 fails the build". So the page has to claim a 200 to become `404.html`, and a catch-all with a 200 is what triggers the bug in item 2.
  - 0.1.1: fixed. Tested: a hydrated catch-all with `loaded({}, { status: 404 })` is written as `404.html`, and shown at an unknown URL.
- **Guess:** whether the browser would show the right page when `404.html`, which was rendered for `/404`, is served at another URL. It does: `/songs/nope` shows the song page's own "Song not found". The readme says "The browser finds the page by its path", but the comment on `start()` says "The page is the one that the payload names, and not the one that the path matches". Both are true, for different documents, and neither place says so clearly.
  - 0.1.1: documented now, in "Static sites", for hydrated and for client-rendered pages. Tested: `/songs/nope` still shows "Song not found", with the status 404. The comment on `start()` is unchanged.
  - 0.4.0: the comment is still unchanged. Checked by reading it.
- **Without a catch-all page** (tested with a page at `/404` only), an unknown URL shows an unstyled "404 Not found." and no link. The document's title still comes from the page that isn't shown.
  - 0.1.1: unchanged, for client-rendered pages. Tested with `notFound: "/not-found"` and no catch-all page: the same "404 Not found.", with the title of the page that isn't shown. See "Found with 0.1.1".
  - 0.4.0: unchanged. Tested in a single-page app too: without a catch-all page, `/nope` shows the same "404 Not found.", with no link and the title "Songs". "Single-page apps" says this.

**Wanted:** `prerender: { notFound: true }`, which writes `404.html` and expects the status 404.

0.1.1: fixed, under that name. It accepts the status 404 or 200.

### 4. `?set=raki`, and one file per path

All pages have `mode: () => "client"`, as they had `renderingMode: "client"` in Rakkas. The file is a shell, and `clientLoad` reads the query string in the browser. Every song has its own file, and a song opens with and without `?set=`.

- **Wrong for client-rendered pages: the type of the props.** The readme says "A client-rendered page […] has the `clientLoad`'s data from its first render, because there's nothing to hydrate." The generated type doesn't know the mode, and has the server's empty data in it too:

  ```
  Property 'song' does not exist on type '{} | { set: string; song: Song | undefined; }'.
  ```

  I used the readme's pattern for optional data (`"song" in props`), in the component and in `head`. For this page, it checks for a case that can't happen.

  - 0.1.1: fixed. The `in` checks are gone from the component and from `head`, and `tsc` passes. Tested: with the page's mode set back to hydrated, the type has the empty data again, which is right.

- **Missing: what a prerendered, hydrated page does with a query string.** The alternative was to prerender the charts themselves. Tested: with `clientLoad` alone, the file has "Song not found" as its content and its title, because `clientLoad` doesn't run on the server. The script then corrects it. The build reports nothing, and a crawler or a slow phone gets the wrong page. The "Prerendering pages" section should say that a file is the same for every query string, and that a page that reads one needs `"client"` mode or a `clientLoad`.
  - 0.1.1: documented now, in "Prerendering pages". The behaviour is unchanged. Tested: a hydrated song page is still written with the title "Song not found - Songs", and the build reports nothing. The new type at least makes the component handle the missing data.
  - 0.4.0: unchanged. Tested: the same title in the file, and no report.
- **Error, a good one:** `"/songs/zalim?set=raki" is not a valid page path: a path must begin with a slash, and have no query string and no hash`. The readme doesn't state this rule.
  - 0.1.1: documented now. Tested: the message is the same.

### 5. `<Head>` and `<ResponseHeaders>`

- `<Head title>` became the `head` export. This was easy, and the Preact readme says where to look.
  - 0.1.1: unchanged. Checked in the readme and in the app.
- **`head` functions aren't in a shell**, which the readme does say. So a song's file has the title "Songs" until the script runs, as in the old app. But `(props, { url, params })` could be called for a shell when the function only needs `params`.
  - 0.1.1: unchanged. Checked in the built files: every song's title is "Songs" until the script runs.
  - 0.4.0: the same in a single-page app, where every page has the title of `index.html` until the script runs. "Single-page apps" says this.
- `<ResponseHeaders status={404}>` has no equivalent for a static or client-rendered page, so I removed it. It never affected the static site. The status now comes from the host: A song that doesn't exist has no file.
  - 0.1.1: unchanged. Checked in the readme and in the browser: the status still comes from the host.

## Prefetching and offline use

This is the property that the app depends on, and the docs say the least about it.

- **Missing: the values of `prefetch`.** The Preact readme says "when the page's modules are prefetched, before a click. The default is `"hover"`", and lists no other value for `Link`. It does list three for `LinkContainer` (`"hover"`, `"tap"`, or `"never"`), which suggests that `"eager"` doesn't exist. It does, along with `"viewport"` and `"idle"`, but only the `.d.ts` files say so.
  - 0.1.1: documented now, with all six values. Checked against the `.d.ts` file.
- **Missing: what prefetching guarantees.** Nothing says whether a prefetched page opens without a network, or whether it depends on the HTTP cache. I had to test it. It works in Chromium, Firefox, and WebKit, even with `cache-control: no-store`. That's worth promising in the readme.
  - 0.1.1: documented now: "a page without server data that was prefetched opens without a network connection". Tested again in the three browsers, with and without `no-store`: all 56 links open offline.
- **Bug: a link that can't load its page destroys the app.** When the network is off and the page's modules aren't loaded, a click ends at the browser's own error page, and the page that was open is gone. A refetch is documented to do better ("no response at all (the network is down), leaves the page as it is"), and a navigation should too. My first version had this problem with "Back to songs", on a song that was opened directly. That worked offline in the old app, so it was a regression. It's fixed with `prefetch="eager"` on those links.
  - 0.1.1: unchanged. Tested in Chromium, in a copy of the app with prefetching turned off: a click while offline ends at `chrome-error://chromewebdata/`. The readme doesn't mention it. This is the most important item that's left.
  - 0.4.0: unchanged. Tested in Chromium with `prefetch="never"`, in the prerendered app and in a single-page app with split code: both clicks end at `chrome-error://chromewebdata/`. It's still the most important item that's left. This app no longer runs into it, because its only script has every page. All 56 links open offline in Chromium, Firefox, and WebKit without `prefetch="eager"`, so that's gone.
- **Missing: the default of `preload`**, and whether it calls `clientLoad` or only requests the server's data.
  - 0.1.1: documented now: the default is `false`, and "A `clientLoad` doesn't run before the navigation." Checked by reading it.

## Setup

- **Missing: `allowImportingTsExtensions`.** The readme says that `tsconfig.json` needs `"@bartokjs/pages/env"` in its `types`, and nothing else. But its own snippets import `./routes.gen.ts`, which TypeScript rejects without that option: `TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.` That option needs `noEmit` or a similar one. Only the example's `tsconfig.json` has them.
  - 0.1.1: documented now, with `noEmit`. Tested: the options that it lists are enough with TypeScript 6, but not with 5.5. See "Found with 0.1.1".
- **Missing: Preact's tsconfig.** Neither readme says that an app needs `"jsxImportSource": "preact"`.
  - 0.1.1: documented now, in the Preact readme. Checked by reading it; the app has the same setting.
- **Wrong: the install commands in the Preact readme leave out `vavite`.** Its `npm install -D vite @preact/preset-vite` looks complete, and has nothing that runs the server entry in development. The Pages readme has vavite, in commands that are for React.
  - 0.1.1: fixed. Checked by reading them.
- **Missing: a Preact example.** All four example apps are React.
  - 0.1.1: unchanged. The readme lists the same four apps, and I didn't download them again. The Preact readme now has a complete Vite config, and says what differs from React.
  - 0.4.0: the readme lists a fifth app, for a single-page app, and doesn't say that any of them uses Preact. I didn't download it.
- **Chicken and egg:** before the first build, `tsc` reports the missing `routes.gen.ts`, and then an implicit `any` for everything that depends on it. The readme says to commit the generated files, but not that the first step is to run Vite once.
  - 0.1.1: documented now: "run `vite` or `vite build --app` once before the first type check". Checked by reading it.
- **Missing: the generated files and Prettier.** They have `/* eslint-disable */`, but `prettier --check` fails on both. I added a `.prettierignore`.
  - 0.1.1: documented now. Tested: both files still fail `prettier --check` without the ignore file. This app now has the pattern from the readme.
- **Missing: the rule for a page's exports.** The only sentence about it is in "Server forms": "The exports of a level have fixed names." It belongs in "Exports". `folkus.page.tsx` exported its songs, and the build rejected it.
  - 0.1.1: documented now, in "Exports". Checked by reading it.
- **Unclear: where `mode` goes.** "Rendering modes" shows `fsRoutes({ mode })`, but an app that follows "Setup" never calls `fsRoutes()`. `pages({ mode })` is what it needs, and that's only mentioned at the end of "Vite config defaults".
  - 0.1.1: documented now. The example is `pages({ mode })`. Checked by reading it.

## Error messages

- **Punctuation:** ``a page cannot export `songs` What it can export: default, Boundary, …`` is missing a period or a colon after the name. The message is otherwise exactly right.
  - 0.1.1: fixed. Tested: ``a page cannot export `songs`. What it can export: default, …``
- **Very good:** `Invalid route pattern "/_app/data/{+path}": {+path} stands for the slash before it too, so the pattern has none there; write "/_app/data{+path}"`. It had the fix in it.
  - 0.1.1: unchanged. Tested with another pattern.
- **Very good:** when the built server fails to start, the prerender error includes the command and everything that the server wrote.
  - 0.1.1: unchanged. Tested with the same broken route.

## The docs, as an installed package

- **Wrong: dead links in `node_modules/@bartokjs/pages/readme.md`.** Links to `../bartokjs`, `../bartokjs/docs/fastly-compute.md`, `../react`, `../../examples/…`, `../../playgrounds/preact`, and `src/readme.md` assume the repository's folders. `src` isn't published at all, and the Preact readme links to its own `src/readme.md` too.
  - 0.1.1: fixed. Checked with a search: neither readme has a relative link any more.
- **Unclear: `llms.txt` lists Bartok Pages under "Optional"**, with a GitHub URL. An agent that starts there isn't told that the installed package has the readme.
  - 0.1.1: documented now. The packages are still under "Optional", and a new line says where the installed readmes are. Checked by reading it.

## Not the framework's fault

- `pnpm test` already failed on `main`: one type error (the key "A - phrygian on C#") and three ESLint parsing errors. Both kinds are fixed here.
  - 0.1.1: not about the framework. `pnpm test` passes.
- Vite 8 is required, so Vitest went from 1 to 5. Vite's own message suggested replacing `vite-tsconfig-paths` with `resolve.tsconfigPaths`.
  - 0.1.1: not about the framework. Vite 8 is still a peer dependency.
