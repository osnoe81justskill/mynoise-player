/**
 * User-added generators — anything the user pastes via "Open by URL"
 * is recorded here so it shows up in the Library and survives across
 * sessions. The Library merges these on top of the bundled `CATALOG`.
 *
 * We capture only the metadata we need to render a card: title, page
 * URL, shortcode (for the album-art lookup), and a free-form keyword
 * list. The full `GeneratorMeta` (stretch arrays, presets, etc.) is
 * always re-fetched on play.
 */

import { persisted } from "./persist";

export interface UserGenerator {
  /** Page URL on mynoise.net (or .world). */
  url: string;
  /** Display name. */
  name: string;
  /** Short-code, e.g. "POLAREXPEDITION", used for album art / search. */
  shortcode: string;
  /** Free-text tags, used by the search box. */
  keywords: string[];
  /** When the user first opened this URL. */
  addedAt: number;
}

export const userGenerators = persisted<UserGenerator[]>(
  "mynoise.userGenerators",
  [],
);

/** Add an entry if there isn't one with the same `url` already.
 *  Returns true when something was actually inserted. */
export function rememberUserGenerator(entry: UserGenerator): boolean {
  let inserted = false;
  userGenerators.update((list) => {
    if (list.some((e) => e.url === entry.url)) return list;
    inserted = true;
    return [entry, ...list];
  });
  return inserted;
}
