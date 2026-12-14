# Copilot instructions

## Test-first workflow for frontend changes

For every requested frontend, UI, layout, styling, interaction, or accessibility change:

1. Inspect the existing Playwright tests and the affected UI.
2. Add or update a focused Playwright test that expresses the requested visible behavior.
3. Run that test and confirm it fails for the expected reason.
4. Implement the smallest production change that satisfies the test.
5. Run the focused test again, then run the relevant unit tests and build.
6. Do not report the change as complete while the focused Playwright test is failing.

This workflow applies even when the user gives a short request such as:

> Make all board squares square and adjust the piece sizes.

For visual requirements, test measurable behavior rather than implementation details. For a square board field, use the field's stable `data-testid`, read its bounding box, and assert that width and height are equal within a small pixel tolerance. The test should cover a representative field or all 64 fields when the requirement applies to every field.

## Playwright conventions

- Tests are in `tests/` and use `@playwright/test`.
- Use `getByRole`, accessible names, and stable `data-testid` values.
- Board selectors use `board`, `square-a1` through `square-h8`, and semantic piece IDs.
- Use web-first assertions; do not use fixed sleeps.
- Prefer user-visible behavior over Angular internals, CSS class names, or DOM structure.
- Use `npm run e2e -- --project=chromium` for the focused browser suite.
- Run one test with:
  `npm run e2e:single -- tests/<file>.spec.ts -g "<test name>"`.

## Project commands

- Development server: `npm start`
- Unit tests: `npm test -- --watch=false`
- Playwright tests: `npm run e2e`
- Production build: `npm run build`

## Git commit conventions

- Use Semantic Commit Messages in Conventional Commits format.
- Start every commit message with a type such as `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `build:`, `ci:` or `chore:`.
- Add a scope when it improves clarity, for example `feat(chess): detect attacks`.

## Project context

- Angular standalone application using TypeScript and SCSS.
- The chessboard is responsive and must remain centered without horizontal overflow.
- The current board orientation is white at the bottom.
- Chess rules belong in framework-independent TypeScript domain code.
- Stockfish runs through a Web Worker; UI components must not depend on worker protocol details.
- `SPEC.md` defines product behavior and architecture; `PLAN.md` defines the implementation sequence.
