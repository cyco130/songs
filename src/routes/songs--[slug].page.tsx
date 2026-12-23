import { Link } from "@bartokjs/preact";
import { Fragment } from "preact";
import { songs as mainSongs } from "src/songs";
import { songs as rakiSongs } from "src/raki-songs";
import type { Levels } from "../routes.gen.ts";

type Level = Levels["songs--[slug].page"];

export function clientLoad({ params: { slug }, url }: Level["client"]) {
	const set = url.searchParams.get("set") ?? "";
	const songs = set === "raki" ? rakiSongs : mainSongs;

	return { set, song: songs.find((song) => song.slug === slug) };
}

export const head: Level["head"] = (props) => ({
	title: `${"song" in props && props.song ? props.song.title : "Song not found"} - Songs`,
});

export default function SongPage(props: Level["props"]) {
	// The type allows for a page that the server renders without `clientLoad`.
	if (!("song" in props) || !props.song) {
		return (
			<main className="prose p-4">
				<h1>Song not found</h1>
				<p className="mt-8">
					<Link prefetch="eager" className="underline" href="/">
						Back to songs
					</Link>
				</p>
			</main>
		);
	}

	const { set, song } = props;

	const maxLineLength = Math.max(
		...song.chords.flatMap((section) =>
			section.lines.map((line) => line.length),
		),
	);

	return (
		<main className="p-4">
			<h1 className="pb-4 text-3xl">
				{song.title}
				<br />
				<small>({song.key})</small>
			</h1>

			<table className="m-0 w-full max-w-lg table-fixed">
				<tbody>
					{song.chords.map((section, i) => (
						<Fragment key={i}>
							<tr className="border-0">
								<th
									className={"text-left " + (i ? "pt-2" : "")}
									colSpan={maxLineLength}
								>
									{section.name}
								</th>
							</tr>
							{section.lines.map((line, i) => (
								<tr key={i} className="border-0">
									{line.map((chord, i) => (
										<td className="border border-gray-300 p-2 text-sm" key={i}>
											{chord}
										</td>
									))}
									{line.length < maxLineLength && (
										<td
											className="p-2"
											colSpan={maxLineLength - line.length}
										></td>
									)}
								</tr>
							))}
						</Fragment>
					))}
				</tbody>
			</table>

			<p className="mt-8">
				<Link prefetch="eager" className="underline" href={"/" + set}>
					Back to{" "}
					{set ? `${set[0]!.toUpperCase() + set.slice(1)} setlist` : "songs"}
				</Link>
			</p>
		</main>
	);
}
