# AI Assistant Instructions for `quiz-editor-app`

Concise, project-specific guidance for coding agents working here.

## What this app is
- Vite + React + TypeScript SPA that edits Quizdown-Extended Markdown in `public/quizzes` and previews live with quizdown/shiki (two-pane editor + preview).
- Dev-only REST-ish endpoints power file IO under `/__quiz-editor`; static builds do not expose them.

## Architecture (read these first)
- [src/App.tsx](../src/App.tsx): Owns theme (`data-theme` + `color-scheme`), file list, active file, draggable split, and wires buttons to the editor ref (`save`, `appendQuestion`). Uses `/__quiz-editor/list` and `/__quiz-editor/quizzes/<file>`; preview reads `/quizzes/<file>`.
- [src/components/Quiz/QuizMarkdownEditor.tsx](../src/components/Quiz/QuizMarkdownEditor.tsx): Lazy-loads `@monaco-editor/react`; fetches `/__quiz-editor/quizzes/${fileName}` on change; tracks `latestValue` ref as save source; `Cmd/Ctrl+S` triggers `save()`; `appendQuestion` edits the model and refocuses.
- [src/components/Quiz/QuizComponent.tsx](../src/components/Quiz/QuizComponent.tsx) + [src/components/Quiz/Quiz.tsx](../src/components/Quiz/Quiz.tsx): Quizdown renderer; builds quiz id from `window.location.pathname` + `name` (changing this breaks persisted IDs); registers Shiki languages (Python + local Robot grammar) and themes (`github-light`/`github-dark`), selecting by app theme; colors come from CSS variables on `document.documentElement`.
- [src/components/Quiz/QuizStore.ts](../src/components/Quiz/QuizStore.ts): Zustand + `persist` under `quiz-results`; APIs `addQuizResult` and `getQuizResults`; if you log results, use this store instead of new persistence.
- [vite.config.ts](../vite.config.ts): `quizEditorPlugin` exposes `/__quiz-editor/list` and `/__quiz-editor/quizzes/<path>` with path normalization and `public/quizzes` sandboxing; port 4173.

## Workflows
- Install: `npm install`.
- Dev (with editor endpoints): `npm run dev` → http://localhost:4173.
- Build/preview (no editor endpoints): `npm run build` then `npm run preview`.
- Type-check: `npm run typecheck`.

## Conventions & gotchas
- File paths are always relative to `public/quizzes`; strip leading slashes when creating files (mirrors `App` prompt logic).
- Keep editor imperative API stable (`save`, `appendQuestion`)—`App` depends on it for buttons/shortcuts.
- Theme-aware: prefer existing CSS variables; Monaco uses `vs`/`vs-dark`, Shiki uses `github-light`/`github-dark`.
- Quizdown IDs and localStorage keys depend on pathname—avoid altering the ID scheme unless you migrate stored data.
- Dev-only endpoints live in the Vite server; add new file behaviors there rather than separate servers.

## Useful references
- Example quiz syntax and frontmatter: [public/quizzes/Example.md](../public/quizzes/Example.md).
- Editor layout/styles: [src/index.css](../src/index.css) and [src/components/Quiz/Quiz.css](../src/components/Quiz/Quiz.css).

If anything here drifts from the code, update this file. Ask for clarifications when behavior is ambiguous.