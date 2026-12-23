import { pages } from "@bartokjs/preact/vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { vavite } from "vavite";
import { defineConfig } from "vite";
import { songs as rakiSongs } from "./src/raki-songs.ts";
import { songs as mainSongs } from "./src/songs.ts";

// The build writes these paths as files and doesn't follow links, so a new
// page has to be added here. A new song doesn't.
const paths = new Set([
	"/",
	"/folkus",
	"/raki",
	...[...mainSongs, ...rakiSongs].map((song) => `/songs/${song.slug}`),
]);

export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [
		tailwindcss(),
		preact(),
		pages({
			// Every page is rendered in the browser: The lists need localStorage, and
			// a song needs the query string, which a prerendered file can't know.
			mode: () => "client",
			// `notFound` writes `404.html` from the catch-all page.
			prerender: { paths: [...paths], notFound: true },
		}),
		vavite(),
	],
});
