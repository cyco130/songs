import { pages } from "@bartokjs/preact/vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [tailwindcss(), preact(), pages({ spa: true })],
	build: {
		// One script for the whole app. It's small, it saves a round trip on a slow
		// connection, and once any page has loaded, all of them open offline.
		rolldownOptions: { output: { codeSplitting: false } },
	},
});
