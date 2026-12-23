# Songs

Deploy with `pnpm run deploy`.

`pnpm build` writes the whole site into `dist/client` as static files. New songs are included automatically. A new page has to be added to the list of paths in `vite.config.ts`.

`pnpm start` serves the built files as Cloudflare Pages does.
