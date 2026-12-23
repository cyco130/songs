import { start } from "@bartokjs/pages/client";
import { find, renderer, routes } from "./routes.client.gen.ts";

start({ routes, find, renderer }).catch(console.error);
