# Huddle

Party games for one shared phone, built with React 19, TypeScript, Vite 8, Tailwind CSS 4, and Motion. Originally exported from Figma Make.

| Game | How it plays |
| --- | --- |
| Who's likely | Read a question privately and pick a player. They can choose Coin Flip, Red or Black, Odd or Even, or let Surprise Me choose for them. |
| Deep Talk | Take turns answering conversation cards, move between levels, and save keepers. |
| Impostor | Deal secret roles, share clues, discuss, and vote out the impostors. Private Room is currently a UI preview without a realtime backend. |
| Last Sip | Trivia, dares, rules, and coin flips, with a non-alcohol mode. |

## Setup

[.mise.toml](.mise.toml) specifies **Node.js 22** and **pnpm 10.34.3**. Use a current Node 22 release; the locked test dependencies require at least 22.22.2. If you use mise, `mise install` installs the declared tools. Otherwise, install these versions with your preferred tool manager.

Run commands from the repository root. `--ignore-workspace` keeps this exported folder independent of any enclosing pnpm workspace; it can be omitted in a standalone clone.

```sh
pnpm --ignore-workspace install --frozen-lockfile
```

## Development and builds

```sh
pnpm --ignore-workspace run dev
```

Development defaults to [http://localhost:8443](http://localhost:8443), with hot reload. `PORT` overrides the port; `FIGMA_DEV_SERVER_HOST` overrides the default `0.0.0.0` host. In Figma Make, use the existing preview server instead of starting a second copy.

```sh
pnpm --ignore-workspace run build
pnpm --ignore-workspace run preview --port 8444
```

The production build writes to `dist/`. Preview serves that build at [http://localhost:8444](http://localhost:8444); the explicit port avoids conflicting with development. Preview is a local check, not a deployment.

## Checks

```sh
pnpm --ignore-workspace run typecheck
pnpm --ignore-workspace run validate:data
pnpm --ignore-workspace run test:ui
node --test tests/mediaQuery.test.mjs tests/persistence.test.mjs tests/players.test.mjs
```

- `typecheck` checks application code, validation scripts, and Vite configuration without emitting files.
- `validate:data` checks IDs, required text, categories, card-specific fields, and Impostor clues against gameplay limits. Failures identify the source file, record, and field and return a nonzero exit code.
- `test:ui` runs all Vitest tests, including component interactions, game rules, session restoration, and dataset validation.
- The Node command runs the remaining media-query, persistence, and player-normalization regression tests.

Run the production build above as a final check. Vite currently reports a warning for a JavaScript chunk larger than 500 kB; this does not fail the build.

## Local state

Browser storage is scoped to the site's origin, with no account synchronization:

- `localStorage` stores the roster, theme preference, sound, haptics, content mode, hidden how-to preferences, age acknowledgment, and non-alcohol preference under `huddle:*` keys. The roster editor's saved copy uses `huddle:savedRoster`. These survive reloads.
- `sessionStorage` stores Impostor progress under `huddle:impostor`. Valid progress restores after refresh with the discussion timer paused; invalid or incompatible saves return to setup. This storage belongs to the browser tab's session.
- Shared statistics, haunted cards, how-to seen flags, and Who's likely question history live in memory and reset on reload. Deep Talk and Last Sip progress also resets when their screen unmounts.

## Figma Make configuration

Keep `.figma/`: [vite.config.ts](vite.config.ts) imports [.figma/make/site.json](.figma/make/site.json) for HTML metadata and robots settings, alongside checked-in preview helpers. The current site configuration disables search indexing. `FIGMA_PUBLIC_URL`, when supplied, sets the asset base URL; local use defaults to `/` and needs no Figma sign-in or secrets.

Use the package scripts for local work. The `.figma/make` shell launchers and deployment command belong to the Figma workflow.
