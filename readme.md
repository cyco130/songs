# Songs

Deploy with `pnpm run deploy`.

The app is a single-page app: `pnpm build` writes one HTML file, one script, and one style sheet into `dist`. Cloudflare Pages sends `index.html` for every path that has no file, as long as there's no `404.html`.

`pnpm start` serves the built files as Cloudflare Pages does.
