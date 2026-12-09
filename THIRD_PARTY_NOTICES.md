# Third-party notices

ScriptureType is an independent project and is not affiliated with Monkeytype.
No Monkeytype source code or assets are included.

The deployed site ships the following third-party components. The full license
texts are in [`public/licenses/files/`](public/licenses/files/) and are linked
from the public [`/licenses`](public/licenses/index.html) page.

## Application code

- **ScriptureType** — MIT. See [`LICENSE`](LICENSE) and
  [`public/licenses/files/scripturetype-MIT.txt`](public/licenses/files/scripturetype-MIT.txt).

## Bible text

- **Schlachter-Bibel 1951** — © 1951 Genfer Bibelgesellschaft, licensed under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Source: [eBible.org edition `deu1951`](https://ebible.org/deu1951/).
  See [`public/bible/sch1951/LICENSE.txt`](public/bible/sch1951/LICENSE.txt)
  for attribution, and
  [`public/bible/sch1951/MODIFICATIONS.md`](public/bible/sch1951/MODIFICATIONS.md)
  for the changes made for ScriptureType.
  The orthography was modernised (mainly ß → ss after a short vowel); wording,
  grammar and proper names are unchanged. The original licensor does not endorse
  these changes.

## Fonts (SIL Open Font License 1.1)

- **Source Sans 3** — [`OFL-source-sans-3.txt`](public/licenses/files/OFL-source-sans-3.txt)
- **Source Serif 4** — [`OFL-source-serif-4.txt`](public/licenses/files/OFL-source-serif-4.txt)
- **IBM Plex Mono** — [`OFL-ibm-plex-mono.txt`](public/licenses/files/OFL-ibm-plex-mono.txt)

## Icons (ISC)

- **Lucide** — [`lucide-ISC.txt`](public/licenses/files/lucide-ISC.txt)

## UI and runtime libraries (MIT)

- Svelte — [`svelte-MIT.txt`](public/licenses/files/svelte-MIT.txt)
- bits-ui — [`bits-ui-MIT.txt`](public/licenses/files/bits-ui-MIT.txt)
- shadcn-svelte — [`shadcn-svelte-MIT.txt`](public/licenses/files/shadcn-svelte-MIT.txt)
- Tailwind CSS — [`tailwindcss-MIT.txt`](public/licenses/files/tailwindcss-MIT.txt)
- tailwind-variants — [`tailwind-variants-MIT.txt`](public/licenses/files/tailwind-variants-MIT.txt)
- clsx — [`clsx-MIT.txt`](public/licenses/files/clsx-MIT.txt)
- tailwind-merge — [`tailwind-merge-MIT.txt`](public/licenses/files/tailwind-merge-MIT.txt)
- tw-animate-css — [`tw-animate-css-MIT.txt`](public/licenses/files/tw-animate-css-MIT.txt)

## Build tooling

Vite, TypeScript, Vitest, svelte-check and their transitive dependencies use
permissive MIT, Apache-2.0, ISC, BSD-3-Clause or OFL licenses. They are used to
build the site; their license texts are distributed with the corresponding npm
packages and recorded in `pnpm-lock.yaml`.

## Themes

The colour palettes are original ScriptureType compositions. Some are inspired
by widely used community colour schemes; theme names are descriptive and do not
imply affiliation. The former “Serika” themes were renamed to “Amber” to keep
the project independent of Monkeytype’s GPL-3.0 branding.
