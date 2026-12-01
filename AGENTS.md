
# Villa model maintenance

- Keep the plan and original photos in `assets/Photos Ansal A 60/` intact. Record evidence and dimensional assumptions in `docs/existing-condition-review.md`.
- Edit dimensions in metres under `src/model/`. The README maps areas to files. Reuse the wall, deck and repetition helpers in `build.js`. Preserve the courtyard, terrace and stair openings.
- Put design studies in `src/model/finishes.js`. The viewer and GLB use the same geometry. The export uses the base palette.
- Keep the viewer usable by opening `index.html` directly, with no dependencies, server or network.
- Run `node tools/export-model.cjs` after a change to geometry or the base palette, then run `node --test`. Refresh the relevant planning sheets if the layout changes.

- Keep the realistic assets lazy and separate from the planning renderer. Run `node tools/bake-light.cjs` after changes to geometry or light-bake inputs. Keep [realistic view notes](docs/realistic-view.md) aligned with its approximations and the assets used.
