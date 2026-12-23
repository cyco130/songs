import type { HeadOf } from "@bartokjs/pages";
import { Link } from "@bartokjs/preact";

// For every path that no other page has. The build writes it as `404.html`,
// which Cloudflare Pages sends, with the status 404, for a path without a file.
export const head: HeadOf = { title: "Not found - Songs" };

export default function NotFoundPage() {
	return (
		<main className="prose p-4">
			<h1>Not found</h1>
			<p className="mt-8">
				<Link prefetch="eager" className="underline" href="/">
					Back to songs
				</Link>
			</p>
		</main>
	);
}
