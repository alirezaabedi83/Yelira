# Verification record

Actual environment: Node v22.16.0, npm 10.9.2, globally available TypeScript. `npm test` compiled the independent TypeScript modules and executed 28 tests: 28 passed, 0 failed. Initial run: 26/27 passed; malformed nested Cloze delimiters were incorrectly accepted. Parser fixed and original test retained. Code review also identified that a fully answered session was discarded by the loader before the user viewed results; corrected and added a regression test.

`npm install --package-lock-only`: failed EAI_AGAIN resolving registry.npmjs.org; dependency lockfile unavailable. `npm run typecheck` and `npm run build`: attempted, blocked by missing React/React DOM packages and type declarations. No successful full build, browser test, screenshot or mobile verification is claimed.

## Manual checks after installation (not yet executed)
| Check | Expected |
|---|---|
| CRUD, blank/duplicate name, empty question/answer | Valid changes persist; invalid inputs rejected |
| Deck deletion with active session | Confirmation, associated cards and session removed |
| Reload mid-session | Same next card and previous statistics |
| Reload after final answer | Completed session available for result |
| Timed mode and change tab | Real deadline, warning at 5s, expiry wrong |
| Double click and click at expiry | At most one grade per card |
| Early finish | Unanswered cards unchanged |
| No due cards | No session; next date where applicable |
| Corrupt storage from console | Recover with safe empty data or discard invalid session |
| Invalid and valid JSON | Reject invalid without replacement; confirm valid replacement |
| Search + due filter | Both conditions applied |
| Cloze add/remove/reorder/duplicates | Preserve matching blank progress |
| Undo, redo, new grade after undo | Restore review state; clear redo branch |
| Written quiz | Correct trimmed answers; no scheduling changes |
| Mobile viewport and keyboard | No horizontal overflow; keyboard focus visible |
| Full typecheck and build | Successful after dependency install |

Known design decisions: duplicate identical Cloze blanks identified by their occurrence number; indistinguishable repeated occurrences cannot retain identity across arbitrary deletion/reordering. Editing cards during an active session of that deck is blocked. Leaving study screen unmounts transient timer and undo history; reload also resets both. These behaviors need browser verification and may require adjustment for stricter acceptance.

## Formatting and Vite type declarations — 2026-12-18
- Added `src/vite-env.d.ts` referencing `vite/client` to address the reported CSS side-effect import diagnostic in VS Code. No suppression directives or new runtime dependencies were added.
- Reformatted the TypeScript, TSX, JavaScript tests, CSS, HTML and JSON configuration with two-space indentation. Compared the emitted JavaScript syntax tokens before and after formatting all ten existing TS/TSX/MJS files; they matched. Compared parsed CSS rules and declarations before and after formatting; they matched.
- Ran `npm test` again: 28 passed, 0 failed (see `test-results.txt`).
- The user reported that the earlier version starts successfully in their browser. This revision's full typecheck/build and VS Code diagnostic have not been independently verified with installed Vite/React dependencies; `npm run typecheck` remains blocked in this environment by missing dependencies. Check locally using `npm run typecheck` and `npm run build`.
