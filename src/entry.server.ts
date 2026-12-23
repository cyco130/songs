import { bartok } from "bartokjs";
import { createNodeListener, serve } from "bartokjs/node";
import { pages } from "./routes.gen.ts";

// This server is never deployed. It runs in `pnpm dev`, and for a moment at the
// end of `pnpm build`, which requests every page from it and writes the
// responses into `dist/client`.
const handler = bartok().use(pages).createHandler();

// vavite calls this listener in Vite's development server.
export default createNodeListener(handler);

// The build tells the server its port in `PORT`.
if (import.meta.env.COMMAND === "build") {
	serve(handler);
}

if (import.meta.hot) {
	import.meta.hot.accept();
}
