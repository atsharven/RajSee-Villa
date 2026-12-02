# Findings

**Implementation status, 2 December 2026.** Section 10 records the recheck and edits in the active checkout on `AAA_v6` (starting at `f186162`). Sections 1 to 9 reproduce the incoming audit and its proposed values. Use sections 10 and 11 for current dispositions.


This file is the one findings log for the villa model, the photo reference and the realistic view. Add new findings here instead of creating new report files.


Working rule: the reviewer changes no model, tool, test or generated file. The reviewer writes findings and the exact edits here. Another AI model applies them. The reviewer then takes a fresh pull and rechecks (section 7).


How to read it:
- Every finding has an ID, evidence, a status and, when needed, an owner measurement.
- Status: `proposed` (edit written below, not applied), `fixed` (verified in the repository), `open`, `disputed` (photos disagree), `needs tape` (only a measurement settles it).
- The previous contents of this file (the photo-by-photo audit of 2 December 2026) are in git history: `git show f186162:findings.md`.


Last updated 2 December 2026 against `main` at `cd93117`. The repository is unchanged apart from this file; `node --test` on that commit passes 28 of 28.


## 1. Summary


- The repository problems from the earlier audit are fixed on `main`: `src/model/dimensions.js` is committed, the lightmap and geometry index are current, the photo reference has a test, photos carry an `area` field, GPS coordinates are no longer in the JSON, and groups name their reference photos or state an evidence limit. GPS is still inside the image files (F-30).
- Most dimension changes suggested by the earlier photo audit were applied correctly (section 4). A few were not applied and four stay disputed.
- Your latest review points are written up as proposed edits in section 2: the neighbour's wall and house are higher than our roofline and stand 0.25 m from our right side, the stone portal top is about 0.7 m too low, and the red tower is far too short. The edits were tried on a scratch copy of the repository and then discarded: with them applied, the export and the lightmap bake run and `node --test` passes 29 of 29 (the 28 existing tests plus one new test).
- The front accent canopy stays as it is for now (your decision, 2 December). F-05 is kept below only as a record.
- A second review pass (section 8) found no new floating parts, nothing outside the plot and nothing below ground, but it did find room sizes that differ from the printed drawing by up to 0.23 m (N-01), a few deep overlaps and a cutaway artefact (N-02, N-03), and ten code issues from the repository audit that are still present on `cd93117` with their fixes written out (C-01 to C-10).


## 2. Proposed edits (not applied)


Apply in this order: JSON (2.5), `exterior.js` (2.1, 2.3), `scene.js` (2.2), tests (2.6), then run the three commands in 2.7.


### 2.1 P-01 and P-02: neighbour wall lower than our roof and clear of our right wall


Evidence. The "Neighbour boundary wall" is a blade 7.9 m high (profile height 8.4 from y −0.5) over z −0.15 to 16.45. Our roof parapet top is 7.32 m, our red tower top is 7.40 m and our roof slab is 6.46 m, so the wall stands higher than the whole building. In renders from the right-front it runs straight into the red tower strip. Our right side reaches x 11.825 (parapet and tower box) and the wall face is at x 12.07, a 0.25 m slit that reads as contact from every front angle. In the photos the boundary wall at the right of the facade reaches only about the balcony deck, and the neighbour house behind it is lower than our red window box (`IMG20261103114234`, `IMG20261108113120`, `IMG20261026170030`). The plot is 14.50 m wide (x −2.25 to 12.25), so the wall can stand on the plot line at x 12.25.


Edit `src/model/exterior.js`, line 5, add the two new groups:


```js
  const { roofGuard, frontTower, rearRail, frontStone, neighbourWall } = RajSee.dimensions;
```


Edit `src/model/exterior.js`, replace the `neighbourProfile` block (lines 120 to 127). Heights are from y −0.5, so the tops are 1.8, 2.6, 6.0, 5.5, 5.1 and 3.5 m:


```js
  // The neighbour's wall stays on the plot line and below our roof. Heights are absolute; the boxes start at y = -0.5.
  const neighbourProfile = [
    [-4.98525, neighbourWall.frontTop + 0.5], [-1.1173, neighbourWall.sideTop + 0.5], [-0.15032, neighbourWall.flankTop + 0.5],
    [16.44947, neighbourWall.flankTop], [17.96632, 5.6], [19.48316, 4], [21, 0]
  ];
  for (let i = 0; i < neighbourProfile.length - 1; i++) {
    const [front, height] = neighbourProfile[i], [rear] = neighbourProfile[i + 1];
    boundary.box("Neighbour boundary wall", "boundary", [neighbourWall.x, -0.5, front], [0.18, height, rear - front]);
  }
```


### 2.2 P-03: the realistic scene's neighbour house must not be higher than our parapet


Evidence. `src/advanced/scene.js` lines 67 to 69: "Neighbour volume" top is −0.48 + 7.73 = 7.25 m and "Neighbour roof coping" top is 7.37 m, above our parapet top (7.32 m). Replace those lines (the lintel is unchanged). New tops are 6.95 m and 7.07 m. The house face stays at x 12.32 and the coping at x 12.23, both at least 0.4 m from our right side (x 11.825):


```js
      // The next house stays below our parapet (7.32 m) and clear of our right wall.
      part("Neighbour volume", "context-wall", [12.32,-0.48,1.75], [8.3,7.43,13.5]),
      part("Neighbour front lintel", "cream", [12.3,5.4,1.45], [8.62,.29,.54]),
      part("Neighbour roof coping", "cream", [12.23,6.93,1.59], [8.55,.14,13.82]),
```


### 2.3 P-04: stone portal top


Evidence. The band is 0.85 m thick (5.95 to 6.80 m). The photos show a band about 1.3 to 1.7 m thick whose top stands above the roof parapet:
- `Front from Road.jpg` (crop of `IMG20260910161540.jpg`): camera fitted with the lens data (5.59 mm, 24 mm equivalent) gives the top edge at 7.78 m at the band end and its inner edge at 5.96 m.
- `IMG20261103114234.jpg`: a second fit gives 7.66 m and 5.91 m.
- A reading against the roof guard base gave 7.2 m.
- The model's facade camera (`scene.js`, fitted to the garden photo) renders the band top corner at 0.107 of the image height with the proposed 7.5 m; the photo shows 0.108 (the current 6.80 m renders it about 0.04 lower).
- The inner edge (5.95 m) agreed with both fits and is kept.


Edit `src/model/exterior.js`, lines 49 to 51, replace with:


```js
  facade.box("Front stone surround upright", "cream", [1.125, L.first, 0.66], [0.65, frontStone.bottom - L.first, 1.05 - 0.66]);
  facade.box("Front stone surround top", "cream", [1.125, frontStone.bottom, 0.66], [7.375, frontStone.top - frontStone.bottom, 1.05 - 0.66]);
  facade.box("Front stone roof return", "cream", [1.125, L.roof, 1.05], [7.375, frontStone.top - L.roof, 0.25]);
```


The first upright (line 48, ground to `L.first`) is unchanged.


### 2.4 P-05: tower, roof guard and right door values


Evidence.
- Tower. The model rise is 0.94 m (top 7.40 m). In `IMG20261103114234` the tower top stands about 1.1 m above the stone top (about 9.2 m). A gridded comparison of the fitted facade camera's render against the photo shows the render tower about 1.4 m too low. An earlier reading against the roof guard gave only 1.4 to 1.7 m; that reading assumed the guard height.
- Guard. In `IMG20260910161540` and `Front from Road` the guard reads 0.9 to 0.97 m against the right-door opening. The model has 0.74 m.
- Right door. Both front photos give leaf/opening 0.75 to 0.78 where the model has 1.95/2.35 = 0.83. The transom reads about 0.55 m against 0.40 m.


Values to change in `docs/photo-reference.json`, `dimensions`:


| Group | Value | Now | New |
|---|---|---|---|
| `frontTower` | `rise` | 0.94 | 2.7 |
| `roofGuard` | `height` | 0.74 | 0.9 |
| `rightDoor` | `openingHeight` | 2.35 | 2.55 |


Also change the two `definition` strings so the next reader sees why:
- `frontTower.definition`: "Tower top above roof. Raised from 0.94 m to 2.7 m: in the photo taken from the front garden the tower top stands about 1.1 m above the stone portal top, and a camera fitted to that photo puts it near 9.2 m. Earlier readings against the roof guard gave a lower value. The small dark recesses are of unknown depth. Measure it from the roof."
- `roofGuard.definition`: append " Height raised from 0.74 m to 0.9 m: against the 2.55 m right-door opening the guard reads 0.9 to 0.97 m in two front photos."


No code changes are needed for these three; `exterior.js` and `ground.js` already read them. `ground.js:39` makes the right transom `openingHeight − leafHeight` = 0.6 m.


### 2.5 JSON: two new groups and their photo links


Add under `dimensions` in `docs/photo-reference.json`. The test "The photo reference covers…" requires every group to have `basis`, `definition`, numeric `values`, and either `referenceViews` or `evidenceLimit`; every reference view must be a site photo whose `dimensionRefs` includes the group.


```json
"frontStone": {
  "basis": "photo estimate",
  "definition": "Absolute heights of the cream stone portal's top band on the front face (ground = 0). The inner edge sits just above the first-floor door heads. Estimated from IMG20261103114234.jpg and Front from Road.jpg with a fitted camera; the two fits gave 7.2 to 7.8 m for the top edge. Needs a tape measure.",
  "values": { "bottom": 5.95, "top": 7.5 },
  "referenceViews": ["IMG20261103114234.jpg", "Front from Road.jpg", "IMG20260910161540.jpg"],
  "evidenceLimit": "No tape measure. Two fitted cameras (IMG20261103114234 and Front from Road) put the band's inner edge at about 5.9 m, matching the model, and its top edge at 7.2 to 7.8 m. The model uses 7.5 m, above the 7.32 m roof parapet and below the tower. Measure the top edge from the roof."
},
"neighbourWall": {
  "basis": "photo estimate",
  "definition": "The neighbouring plot's wall along the right boundary. frontTop and sideTop are absolute heights of the low wall beside the street (ground = 0); flankTop is the neighbour's flank seen behind our roof. It must stay below our roof slab and tower. x is the face nearest our villa, on the plot line, which leaves a clear gap beside our right wall. Photos show the wall at about first-floor balcony height near the front.",
  "values": { "x": 12.25, "frontTop": 1.8, "sideTop": 2.6, "flankTop": 6.0 },
  "referenceViews": ["IMG20261103114234.jpg", "IMG20261108113120.jpg", "IMG20261026170030.jpg"],
  "evidenceLimit": "Heights are read against the first-floor balcony and our red tower in three photos. The wall near the street reaches about the balcony deck. The neighbour's flank behind it is lower than our red box window top. Its exact top is unmeasured; it must stay below our roof."
}
```


Add the group name to `dimensionRefs` of these photos (keep any refs already there):
- `frontStone`: `IMG20261103114234.jpg`, `Front from Road.jpg`, `IMG20260910161540.jpg`, `IMG20260910161538.jpg`, `IMG20260910161543.jpg`, `IMG20261108120539.jpg`, `IMG20261108120618.jpg`
- `neighbourWall`: `IMG20261103114234.jpg`, `IMG20261108113120.jpg`, `IMG20261108115332.jpg`, `IMG20261026170030.jpg`, `IMG20261103114247.jpg`
- `frontTower`: `IMG-20260226-WA0089.jpg`, `Iphone Front.jpeg`, `Iphone Front left.jpeg`
- `rightDoor`: `Photo Side entry.jpg`, `IMG20260714105951.jpg`


Add `dimensionEvidence` text (a group must also be in that photo's `dimensionRefs`):
- `IMG20261103114234.jpg`: `frontStone` "The portal's inner edge sits about 0.1 to 0.2 m above the balcony door heads. Its top band is about 1.7 m thick at the right end, far thicker than the 0.65 m pier."; `neighbourWall` "The grey boundary wall at right reaches about the balcony deck. The neighbour house behind it is lower than our red box window top."
- `Front from Road.jpg`: `frontStone` "Top edge at the band end sits just below the roof guard top. A camera fitted to the right door and hall corners puts it at 7.2 to 7.8 m."
- `IMG20260910161540.jpg`: `frontStone` "Full frame of Front from Road. Band thickness is about 1.7 m against a 2.35 m right-door opening."
- `IMG20261108113120.jpg`: `neighbourWall` "Stepped plastered wall with the neighbour balustrade above it, well below our roof."
- `IMG20261026170030.jpg`: `neighbourWall` "The neighbour structure at right is taller than the front wall and lower than our tower."


`node tools/export-model.cjs` rewrites the JSON layout and `src/model/dimensions.js`; do not hand-edit `dimensions.js`.


### 2.6 Tests


In `tests/model.test.cjs`, in "The photographed lobby openings, rear recess and service return stay in place", replace the line that asserts the neighbour wall is higher than the parapets (`assert.ok(Math.max(...neighbour.map(p => end(p, 1))) > Math.max(...parapets.map(p => end(p, 1))));`) with:


```js
  // The neighbour's wall must not rise above our roof slab or tower, and must leave a gap beside our right wall.
  assert.ok(Math.max(...neighbour.map(p => end(p, 1))) < levels.roof, "neighbour wall higher than our roof");
  assert.ok(Math.max(...neighbour.map(p => end(p, 1))) < Math.max(...parapets.map(p => end(p, 1))));
  const ours = parts.filter(p => p.level !== "boundary" && p.level !== "site" && p.p[0] < 12.07);
  const gap = Math.min(...neighbour.map(p => p.p[0])) - Math.max(...ours.map(p => end(p, 0)));
  assert.ok(gap >= 0.4, "neighbour wall is stuck to our right wall (gap " + gap.toFixed(2) + " m)");
  const stone = parts.filter(p => p.name.startsWith("Front stone"));
  assert.ok(Math.max(...stone.map(p => end(p, 1))) > Math.max(...parapets.map(p => end(p, 1))), "stone portal top must clear the roof parapet");
```


In `tests/realistic.test.cjs`, add before "Realistic cutaways use the planning solids and omit scenery":


```js
test("The neighbouring house never rises above our parapet and keeps a gap beside our right wall", () => {
  const top = Math.max(...RajSee.model.parts.filter(p => p.name === "Roof parapet").map(p => p.p[1] + p.s[1]));
  const next = parts.filter(p => /^Neighbour/.test(p.name));
  assert.ok(next.length > 3);
  for (const p of next) assert.ok(p.p[1] + p.s[1] < top, p.name + " is higher than our parapet");
  const ours = Math.max(...RajSee.model.parts.filter(p => p.level !== "boundary" && p.level !== "site" && p.p[0] < 12.1).map(p => p.p[0] + p.s[0]));
  for (const p of next) if (p.s[0] > 1) assert.ok(p.p[0] - ours >= 0.4, p.name + " is stuck to our right wall");
});
```


### 2.7 Commands, in this order


```sh
node tools/export-model.cjs
node tools/bake-light.cjs
node --test
```


Expected: 951 parts, a new `rajsee-villa.glb`, a new `light-data.js`, and 29 of 29 tests passing.


Expected values to read back afterwards: neighbour wall tops 1.8, 2.6, 6.0 (z −0.15 to 16.45), 5.5, 5.1, 3.5 m; wall face x 12.25, gap to our right side 0.425 m; "Front stone surround top" y 5.95 to 7.50; "Front tower red accent" top 9.16 m; "Existing right transom" height 0.60 m; "Neighbour roof coping" top 7.07 m.


## 3. Related edits left undone because the photos disagree


- F-05 front accent canopy and the right wall. The red surround's top slab ends at x 11.14 m and the red tower strip starts at 11.50 m, a 0.36 m gap in the model. From any camera on the front-left the slab's end overlaps the strip and looks joined, and the photos show the same overlap (the real slabs run into the strip). I could not tell which change you want. Options: (a) leave it, since it matches the photos; (b) shorten the surround so the slab ends 0.5 m or more before the strip (`first.js:187`, `trim`/`surroundWidth`); (c) move the strip (`exterior.js:52`). Tell me which and I will write the exact edit here.


## 4. Check of the earlier photo findings


Values read from `src/model/dimensions.js` and the built parts at `cd93117`.


| Earlier finding | Status | What the model has now |
|---|---|---|
| Dining glazing too wide in the centre | fixed, verified | Jambs at x 1.554, 2.180, 3.938, 4.534: lights 0.63 / 1.76 / 0.60 m (shares 0.21 / 0.59 / 0.20) |
| Bedroom 1 road-side window too low | fixed, verified | Sill 0.98 m, head 2.75 m, width 1.25 m, 0.18 m of wall before the rear corner |
| Rear bathroom windows too small and far apart | fixed, verified | 0.92 m wide, 1.23 m high, sill 1.39 m (4.69 m upstairs), 0.46 m apart, both floors |
| Right door side light and rail | fixed, but opening height proposed (P-05) | Side light 0.78 m, rail at 0.75 m, opening 2.35 m |
| Bedroom 1 court entry rail and walkway | fixed | Rail 0.76 m; "Court inner walkway" starts at x 3.64 |
| Court side door leaf and head | fixed | Leaf 1.88 m, head 2.43 m |
| Gate pattern | fixed | Two leaves, 8 rails, wide leaf 66% of the width, bottom −0.32 m; pillar tops 1.25 m (flush with the utility wall, 0.15 m above the side wall) |
| Rear boundary rail | fixed | x 0.5 to 11.98 m, 13 posts |
| Front roof guard rail count | fixed, height proposed (P-05) | 6 rails, height 0.74 m |
| Dress room floor | fixed | "Dressing room floor" deck added with the wood finish |
| Bedroom 1 and 3 niche, plinth, beam | fixed | `nichePlinth`, `beamDrop` (Bedroom 1) and `plinthHeight`, `beamDrop` (Bedroom 3) |
| Kitchen upper cupboards over the sink | fixed | Four on the red wall, ending near z 13.2 |
| Toilet 03 door straddling the cross wall | fixed | Door openings z 14.97 to 15.80 and 17.30 to 18.13; neither crosses z 15.875 |
| Front tower too short | proposed (P-05) | Rise 0.94 m |
| Neighbour wall higher than ours, stuck to our wall | proposed (P-01 to P-03) | Wall 7.9 m high at x 12.07; house coping 7.37 m |
| Stone portal too low | proposed (P-04) | Top 6.80 m |
| Upper front right window glass above canopy | fixed earlier | Glass top 5.50 m, head 5.55 m, canopy underside 5.63 m |
| Serving hatch sill | partly | 0.72 m; photos read about 0.63 m |
| Side wall brick piers absent in one photo | disputed | Piers still present; a second photo shows pier stubs |
| Balcony posts paired, fascia depth 0.5 m | open | Seven single posts, fascia 0.22 m (F-12) |
| Stair landing window, rear entry recess hood bar, frosted glass, tile bands, fixtures | open | not modelled (F-13, F-14) |
| Master front window widths | disputed | 1.13 / 1.14 / 0.89 m; one batch reads 1.25 / 0.97 / 0.89 (F-17) |
| Upper front right window overall size | disputed | 1.75 × 1.47 m in a 2.09 m surround (F-16) |
| Upper courtyard window sills | disputed | Small 1.4 m, large 0.8 m, head 2.65 m (F-18) |
| Bedroom 3 transom against leaf | disputed | Leaf 1.93 m, opening 2.46 m (F-19) |


Repository items: `dimensions.js` is committed; the lightmap and geometry index are current; the mapping file test exists; `area`, `dimensionEvidence`, `referenceViews` and `evidenceLimit` exist as the requested confirmed / assumed split. GPS in the JSON: removed. GPS in the image files: still there (F-30). CI could not be re-run from here; the last green run is `5a289b9`.


## 5. Open findings


### Needs a decision from you
- F-05 (section 3).
- F-30 GPS in the 51 image files. The JSON no longer carries coordinates. The images in `assets/Photos Ansal A 60/` still contain a cell-tower position with altitude, date and time, and the repository is public. `AGENTS.md` says to keep the photos intact, so stripping needs your approval. Git history keeps old versions in any case.


### Needs a tape measure
Each value below is a model estimate. The numbers in brackets are the photo readings.
- F-21 stone portal top and inner edge (model 6.80 / 5.95, proposed 7.5 / 5.95; photos 7.2 to 7.8 / 5.9 to 6.2).
- F-22 tower top above the roof (model 0.94 m, proposed 2.7 m; photos 1.4 to 2.7 m depending on the scale used) and the roof guard height (0.74 m, proposed 0.9 m).
- F-23 neighbour wall: height beside the street (1.8 to 2.6 m) and the neighbour house top (below 7.3 m).
- F-24 leaf height and opening head of every door: entry, court side door, Bedroom 1 court door, right door, rear entry, balcony doors.
- F-25 Bedroom 1 road-side window: sill, head, width and the distance to the rear wall.
- F-26 rear bathroom windows: width, height, sill, spacing.
- F-27 dining glazing jamb positions; master front window widths; upper front right window glass and surround widths.
- F-28 first-floor level (3.3 m) and roof level (6.46 m). Heights above the first floor read 0.3 to 0.9 m higher than the model in several photo fits, so these two levels are the likely common cause of the disagreements in P-04, P-05 and F-16. The fits assume the right door opening, so a measured storey height settles it.
- F-29 landing curb, Terrace 02 seat depth, garden bed radius, balcony fascia depth.


### Open model differences
- F-12 balcony, landing and terrace guard posts are paired flat bars in the photos (about 9 to 10 positions on the balcony against 7 single posts). Fascia depth about 0.5 m against 0.22 m.
- F-13 not modelled: stair landing window, meter niche in the utility pillar, stone ornament patch above the upper windows, drain strip beside the side wall, roof razor wire, dark openings in the tower, frosted glass.
- F-14 bathrooms have no fixtures, tile bands, heater or fan.
- F-15 "Rear entry recess hood" (y 2.48 to 2.66): reported as a dark bar seen from inside Bedroom 2. Rechecked on `cd93117` with a camera at (6.0, 1.55, 14.2) looking at the recess: no bar is visible above the door. Closed, not reproduced.
- F-16 to F-19 disputed values (section 4): front window size, master front widths, upper courtyard sills, Bedroom 3 transom.
- F-20 front boundary changes over time. In the September photos the front wall beside the gate is low (about +0.5 m) with a red fence; from late October it is level with the utility pillar. The model follows the October to November state. The fence is not modelled.


## 6. How the numbers were obtained (for P-04 and P-05)


- Intrinsics: the photos report a 5.59 mm lens (24 mm equivalent) on a 4096 × 3072 frame, so the focal length is about 2,841 px and the principal point is at the frame centre. `Front from Road.jpg` is the top-left 3,899 × 2,356 crop of `IMG20260910161540.jpg`, so its principal point lies below the crop centre.
- A pin-hole camera was fitted by least squares to hand-read corner positions (right door, hall glazing, balcony fascia, red window box). Fit error was 15 px for the front-road photo and about 70 px for the garden photo (pixel readings and assumed door heights). Treat results as ±0.4 m.
- The facade camera in `scene.js` was fitted by an earlier pass to the garden photo. A gridded comparison of its render against the photo (same vertical field of view) shows the stone band top corner within 0.01 of the image height with 7.5 m, which is the main support for that value.
- Where two methods disagreed (stone top 7.2 or 7.7; tower 1.4 or 2.7 m rise) the proposed value is the better-supported one or sits between them, and the group text says so.


## 7. Recheck list for the next fresh pull


1. `node tools/export-model.cjs`, `node tools/bake-light.cjs`, `node --test`: 29 of 29 pass; the glb, `dimensions.js`, geometry index and `light-data.js` are committed and current.
2. The values listed under "Expected values to read back" in section 2.7.
3. The neighbour wall, house and coping tops all below 7.32 m (our parapet) and the wall at least 0.4 m clear of our right side.
4. Renders from the cameras "Front stone and windows" and "Front approach", and from a free camera at the right-front corner: stone top above the roof parapet, tower the tallest element, neighbour lower than our tower and visibly separated from the red strip.
5. The two new groups appear in `docs/photo-reference.json` with `referenceViews` that are site photos whose `dimensionRefs` list the group.
6. A decision on F-30 is recorded here (F-05 is parked by your decision).
7. Section 8: the code fixes C-01 to C-10 that were applied are present and tested, the answer on room-size convention (N-01) is written down, and the deep overlaps in N-02 are trimmed or accepted with a note.


## 8. Second pass: further findings


Everything here was found on `cd93117` with scratch scripts and renders. Nothing is applied. Status of each: `proposed`.


### 8.1 Model


**N-01 room sizes differ from the printed drawing.** Clear room sizes were measured between the built solids at ceiling height (2.95 m on the ground floor, 6.2 m upstairs; solids that are not glass, deck or site), by flood-filling the cell that holds each room label. Printed values are `plan.printedSpans` in `docs/photo-reference.json`. The drawing does not say whether its numbers are clear sizes or wall centre lines, so the sign of the difference is not a defect by itself, but the pattern (most rooms larger in the model) points to walls that are thinner than the real ones or rooms drawn a little large.


| Room | Printed (m) | Model clear x × z (m) | Difference |
|---|---|---|---|
| Dining | 4.94 × 4.05 | 5.00 × 4.09 | +0.06 / +0.04 |
| Kitchen | 3.115 × 5.00 | 3.23 × 4.87 | +0.12 / −0.13 |
| Master bedroom | 6.93 × 4.05 | 7.12 × 4.10 | +0.19 / +0.05 |
| Dress | 3.115 × 2.02 | 3.12 × 1.99 | 0 / −0.03 |
| Study | 3.115 × 3.115 | 3.10 × 3.04 | −0.02 / −0.08 |
| Bedroom 3 | 3.50 × 4.43 | 3.63 × 4.35 | +0.13 / −0.08 |
| Servant room | 3.50 × 2.515 | 3.49 × 2.74 | −0.01 / +0.22 |
| Toilet 01 | 1.84 side | 2.57 × 1.86 | +0.02 |
| Toilet 02 | 2.55 × 1.84 | 2.57 × 1.99 | +0.02 / +0.15 |
| Toilet 03 | 2.55 × 2.18 | 2.72 × 2.10 | +0.17 / −0.08 |
| Toilet 04 | 2.55 × 1.50 | 2.77 × 1.72 | +0.22 / +0.22 |
| Toilet 05 | 3.115 × 3.0 | 3.12 × 3.11 | 0 / +0.11 |
| Toilet 06 | 3.00 × 1.635 | 3.23 × 1.54 | +0.23 / −0.10 |
| Bedroom 1 | 4.00 × (1.35, conflicts with the outline) | 4.01 × 4.37 | 0 / not comparable |
| Bedroom 2 | 3.50 × 4.68 | 3.50 × 5.68 | 0 / +1.00 (check) |


Differences of 0.15 m or more: Toilet 04 (both ways), Toilet 06 (x), Servant room (z), Master bedroom (x), Toilet 03 (x), Toilet 02 (z). The 1.00 m difference for Bedroom 2 is probably the flood fill reaching the rear entry recess, but the printed 4.68 m on `assets/plan-ground.png` runs along the east wall from the Toilet 02 line, so the plan and the model may not describe the same length; check it against the drawing before changing anything. The hall pair (Drawing 5.22 × 5.25) could not be measured this way because its label sits inside the ceiling step.


Needed from you: say whether the printed numbers are clear sizes or centre lines. If clear, the model's wall thicknesses (about 0.11 to 0.16 m) or the room positions need to change so each room is within about 0.10 m of its printed size. If centre lines, no change; add a line to `plan.units` saying so. Either way, lock the answer with a test. A test sketch (put the label list and tolerances in the test; flood-fill code is the same as used for this table):


```js
test("Room sizes stay within 0.25 m of the printed drawing", () => {
  const printed = require("../tools/model-reference.cjs").reference.plan.printedSpans;
  const want = { Kitchen: printed.kitchen, "Master bedroom": printed.master, Dress: printed.dress, Study: printed.study,
    "Bedroom 3": printed.bedroom3, "Servant room": printed.servantRoom, "Toilet 02": printed.toilet02,
    "Toilet 03": printed.toilet03, "Toilet 04": printed.toilet04 };
  // clearSize(level, height, name) floods the open cells around the room label between wall, interior, door and frame solids
  for (const [name, [a, b]] of Object.entries(want)) {
    const [dx, dz] = clearSize(name);
    const ok = (Math.abs(dx - a) < 0.25 && Math.abs(dz - b) < 0.25) || (Math.abs(dx - b) < 0.25 && Math.abs(dz - a) < 0.25);
    assert.ok(ok, name + " " + dx.toFixed(2) + " x " + dz.toFixed(2) + " vs printed " + a + " x " + b);
  }
});
```


**N-02 deep overlaps between solids.** A pairwise scan of all axis-aligned parts (951 parts in the model) found no floating part, none below −0.65 m and none outside the plot. It did find 164 overlapping pairs deeper than 3 cm (excluding glass and frames). Most are 8 cm corner joints between walls and are harmless. These are the deeper ones, worth tidying so bakes and cutaways stay clean:


| Depth | Pair | Where |
|---|---|---|
| 0.16 m | Terrace 02 inner guard return and Upper courtyard back wall | x 4.67, y 3.3, z 9.88 |
| 0.14 m | Front stone roof return and Roof parapet | x 8.43, y 6.46, z 0 |
| 0.12 m | Terrace 02 pergola beam and Upper courtyard back wall | x 4.67, y 3.3, z 9.88 |
| 0.12 m | Bedroom 3 and landing terrace wall and Lounge void rear curb | x 4.83, y 3.3, z 10.38 |
| 0.12 m | First floor slab and Front stone surround upright | x 1.18, y 3.14, z 1.05 |
| 0.12 m | Rooftop room back wall and side wall; front jamb and side wall | x 8.45, y 6.46 |
| 0.11 m | Servant room terrace wall and Upper rear window drip hood | x 8.42, y 5.45, z 16 |
| 0.11 m | Rear side window canopy and Vent stack side return | x 1.77, y 2.68, z 15.5 |
| 0.10 m | Garden side retaining curb and Garden soil | x 1.13, y −0.39, z −4.63 |


The "First floor slab and Front stone surround upright" overlap sits right at the front corner of the portal pier and is the one most likely to show as a notch or flicker from a low camera. With P-04 the stone roof return and the parapet overlap changes, so recheck it after that edit. Edit suggestion: give each of these a 5 mm gap or trim the smaller part to the face of the larger one. A guard test: no two solids that are both wall, interior, roof, floor, parapet or cream may overlap by more than 0.17 m (the thickest wall).


**N-03 cutaway artefact in the roof view.** In the Roof cutaway, "Terrace 02 planter lintel" (`first.js:246`, `overhead.box`, x −0.08 to 0.27, y 6.46 to 6.70, z 10.13 to 11.78) floats beside the roof outline because the wall below it is cut away. No other part floats in the ground, first or roof cutaway (spiral treads in the cutaways rest on their pole). Edit suggestion: either leave it (a cutaway shows only what is above the cut) or give the lintel a short post below it that stays in the roof cutaway.


**N-04 coplanar faces.** 192 pairs of axis-aligned solids share a face plane facing the same way and overlap in area, which can flicker in a render. Only 11 pairs overlap by more than 0.15 m²; the largest is 0.28 m² (Rooftop room front jamb with the room's side walls, at x 8.45 and 11.53, y 6.46 to 8.50). The rest are glass/frame pairs and wall corners. Low priority; fix the rooftop room corners by shortening the jamb by 0.001 m or by making the side walls end at the jamb.


**N-05 the neighbour house is a plain box.** From the side and rear cameras the realistic scene shows the neighbour house (`scene.js:67-76`) as a featureless 13.5 m long box with one balcony at its far end. The photos show plaster, windows and a balustrade. Context only; add openings if the side and rear views matter.


**N-06 label inside a solid.** The "Drawing / hall" room label lies inside the hall ceiling step at 2.95 m, which makes any label-based measurement of the hall fail. Move the label point to x 8.5, z 3.5 (clear floor) if the label is used for measurements.


### 8.2 Code and tools (still present on `cd93117`)


These were first reported in the repository audit and checked again against the current files. Line numbers are for `cd93117`.


**C-01 wall openings are not validated** (`src/model/build.js:28-33`). Unsorted or overlapping openings give hidden overlapping solids with no error. Demonstration: `wall("w","wall","x",0,[0,10],[0,3],0.2,[[6,7,1,2],[3,4,1,2]])` builds 6 parts with 5 overlapping pairs. All 32 walls in the model are fine today. Fix, first line inside the `for` loop:


```js
      for (const [start, end, sill, head] of openings) {
        if (start < cursor - 0.00001 || end <= start || head <= sill) throw Error(name + ": openings must be sorted, separate and positive");
        section(cursor, start, base, top);
```


**C-02 failed renderer start leaks GPU programs and a retry skips setup** (`src/advanced/render.js:14-22`, `src/viewer/realistic.js:230-234`). If the fifth `gpu.program(...)` throws, the earlier four are never deleted, and each retry repeats it. `assets` is set before `setup()`, so if `setup()` throws the retry skips setup and leaves the controls unbound. Fix in `render.js`:


```js
  const created = [];
  const make = (vertex, fragment) => { const program = gpu.program(gl, vertex, fragment); created.push(program); return program; };
  let programs;
  try {
    programs = {
      depth: make(s.depthVS, s.depthFS),
      scene: make(s.meshVS, s.meshFS(keys.length, keys.indexOf("floor"), keys.indexOf("leaf"), keys.indexOf("kitchen-accent"), keys.indexOf("interior"), false)),
      glass: make(s.meshVS, s.glassFS(keys.length)),
      sky: make(s.fullVS, s.skyFS),
      down: hdr ? make(s.fullVS, s.downFS) : null,
      up: hdr ? make(s.fullVS, s.upFS) : null,
      post: make(s.fullVS, s.postFS),
    };
  } catch (error) { created.forEach(program => gl.deleteProgram(program.id)); throw error; }
```


and in `realistic.js`:


```js
      if (!assets) {
        const loaded = await prepare();
        setup();
        assets = loaded;
      }
```


The clipped scene program built later by `sceneProgram(true)` should go through `make` too.


**C-03 orbit goes under the ground on outside cameras** (`realistic.js:162`, `:166`). Pitch can reach −0.32 rad. The default front camera has a radius of 19.8 m around a target at y 2.8, so the eye reaches y ≈ −3.4 m (and about −10 m after zooming out), and the view shows the underside of the terrain. Fix: clamp so the eye stays above 0.4 m.


```js
  function minPitch() {
    if (camera.inside) return -1.10;
    const radius = (camera.fitDistance?.(canvas.clientWidth / canvas.clientHeight) ?? cameraDistance) / zoom;
    return Math.max(-.32, Math.asin(Math.max(-1, (0.4 - camera.target[1]) / radius)));
  }
  function orbit(dx,dy) {
    yaw += camera.inside ? -dx : dx;
    pitch = Math.max(minPitch(), Math.min(Math.PI/2-.0001, pitch+dy));
    redraw();
  }
  function magnify(value) {
    zoom = Math.max(.60, Math.min(camera.inside ? 1.7 : 4, zoom*value));
    pitch = Math.max(minPitch(), pitch);
    redraw();
  }
```


**C-04 window resize rebuilds every render target** (`render.js:83-91`). Any 1 px change in canvas size frees and re-creates up to six targets (the main one in RGBA16F at up to 2.2 megapixels, plus mirror and bloom). Dragging a window edge over 100 px does about 100 reallocations. Fix: round the backing store up to a multiple of 16 so small changes reuse the targets (the canvas keeps its CSS size, so the picture scales by under 2%):


```js
    const w = Math.max(16, Math.ceil(cssW * dpr / 16) * 16), h = Math.max(16, Math.ceil(cssH * dpr / 16) * 16);
```


**C-05 the page's stale-lightmap check ignores part positions** (`src/advanced/mesh.js:40-42`). The layout checksum covers part index and face size only, so moving a wall without resizing it loads the old shadows with no warning (only test 17 catches it). Fix: include the part's position and size. This changes the checksum, so `node tools/bake-light.cjs` must be run afterwards.


```js
        let checksum = 2166136261;
        for (const {part, x, y, w, h} of faces) {
          const { p, s } = parts[part];
          for (const value of [part, x, y, w, h, ...p, ...s].map(v => Math.round(v * 1000))) checksum = Math.imul(checksum ^ value, 16777619);
        }
```


**C-06 saved finish edits keep junk** (`src/viewer/finish-panel.js:46`). `{ ...saved[preset] }` spreads a string into index keys: stored `{"photo":"abc"}` becomes `{"0":"a","1":"b","2":"c"}` and is written back. Fix:


```js
        const current = saved[preset];
        const edits = current && typeof current === "object" && !Array.isArray(current) ? { ...current } : {};
```


**C-07 generated geometry index lives inside the hand-edited evidence file** (`tools/model-reference.cjs:28-36`). Every export rewrites the `geometryIndex` section of `docs/photo-reference.json` (about 60% of the file), so two branches that edit different dimensions both conflict on it, and diffs are thousands of lines. Fix: write the index to its own generated file and keep only the dimension values in the edited file.


```js
  fs.writeFileSync(path.join(__dirname, "../docs/geometry-index.json"), JSON.stringify(geometryIndex(parts, solids)) + "\n");
```


and change the test "The photo reference covers…" to compare against `docs/geometry-index.json`, and delete `geometryIndex` from `docs/photo-reference.json`. `howToRead.geometryIndex` should then point to the new file.


**C-08 CI triggers and the exact lightmap check** (`.github/workflows/validate.yml`). `on: [push, pull_request, workflow_dispatch]` runs every pull-request commit twice, and the full `bake-light.cjs --check` runs only on a manual dispatch. Fix:


```yaml
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
  schedule:
    - cron: "0 3 * * 1"
...
      - if: github.event_name != 'pull_request'
        run: node tools/bake-light.cjs --check
```


The full check takes about 20 to 45 s. The photo test hashes every photo (about 356 MB), so CI checkout is large; nothing to change unless it gets slow.


**C-09 photo metadata tool can crash on unusual EXIF** (`tools/photo-metadata.py:30-38`). `float(value)` fails if a tag arrives as a tuple (ISO speed can be a tuple on some cameras), and `gps[27][8:].rstrip(b"\x00")` fails if the value is a string. No photo in the folder triggers it today. Fix:


```python
            elif not isinstance(value, int):
                value = [float(v) for v in value] if isinstance(value, tuple) else float(value)
    ...
        if 27 in gps:
            raw = gps[27]
            exif["gps"]["method"] = raw[8:].rstrip(b"\x00").decode("ascii", "replace") if isinstance(raw, bytes) else str(raw)
```


**C-10 texture pack tool opens URLs taken from a remote JSON** (`tools/pack-textures.py:13`). `urlopen` accepts `file://` and other schemes, so a compromised API could pull a local image into the committed `texture-data.js`. Fix, first lines of `load`:


```python
def load(value):
    if not value.startswith("https://"):
        raise ValueError("refusing non-https URL: " + value)
```


### 8.3 Checked and clean


- Floating parts: none in the whole model. Parts below −0.65 m or outside x −2.4 to 12.5, z −5.3 to 21.1: none.
- Cutaways: only the Terrace 02 planter lintel floats in the roof cutaway (N-03).
- Sun and sky: `sun.js` uses Ajmer's latitude (26.45° N) and longitude (74.64° E), the IST offset, and maps north to −X and east to +Z as documented; `sky.js` mirrors the shader gradient.
- Bake: deterministic (no random numbers or clock input); `outsideAt` flood fill is sound.
- A ring of eight exterior cameras, eight named interior and garden cameras and the three floor cutaways were rendered and looked at. Apart from the items above, nothing else stood out. Interior light remains dark and warm against the photos (earlier finding, unchanged).
- Rear entry recess hood bar (F-15): not reproduced.


## 9. Not checked


- A real GPU or phone; the trial renders used software GL at 1,400 × 860.
- The photos' capture time for the 82 without EXIF.
- CI on GitHub after these changes.
- Shader and lighting code (`shaders.js`, `sky.js`, `sun.js`, `foliage.js`).
- Whether the neighbour's real wall stands 0.43 m from our right wall; the plan only gives the plot width (14.50 m).

## 10. Implementation and evidence recheck, 2 December 2026

### Front elevation and boundaries

| Items | Current disposition |
|---|---|
| P-01 to P-03 | The six right-boundary segments now top out at 1.80, 2.60, 6.00, 5.50, 5.10 and 3.50 m above ground-floor zero. The nearest wall face uses the nominal plot line at x = 12.25 m. The resulting 0.425 m gap is a model assumption. The front and rear boundary ends meet the moved wall. The realistic neighbour has a 6.95 m roof volume and 7.07 m coping, below the villa's 7.32 m parapet. |
| P-04, P-05 and F-21 to F-24 | The stone band runs from 5.95 to 7.50 m. The tower top is 9.16 m, the front roof guard is 0.90 m high, and the smaller front door opening is 2.55 m with a 0.60 m transom. These are working photo estimates. The garden image crops the upper left corner, and the road crop repeats a known exposure. The fits in section 6 were supplied by the reviewer. The photo comparison supports the changes in proportion. The tank lid reaches 10.16 m in the model, so the tower is tallest only on the front elevation. |
| F-05, F-12 | Retained the upper right canopy and its glass clearance. Paired guard posts were already present along the balcony, landing and Terrace 02. In the September road image the fascia face is about half the guard height. The updated fascia uses 0.45 m and returns along the exposed side. The exact post station count is still uncertain. |
| F-13 to F-15 | The gate-end meter recess and frosted rear windows already exist. The stepped mark on the stone band is removed tile according to the owner. It stays out of the model. Stair-landing windows, the tower recesses, drain and rooftop wire need secure placement or depth. Bathroom fixtures, heater, fan and tile bands are visible in several originals and remain omitted. The master bath views clearly show a tub, twin basins and WC. F-15 remains closed on the earlier interior reproduction check. |
| F-16 to F-20, F-25 to F-30 | Retained the disputed glazing and transom dimensions, provisional floor heights and November boundary configuration. The serving hatch remains at the existing estimated sill pending a measured counter/sill reference. The owner has no storey measurement and could not assign the two master bedroom doors. F-30 follows the owner's earlier preference and repository convention. The JSON retains coordinate presence and method. The 51 geotagged originals stay intact. |

### Plan and structural joins

- **N-01.** The owner confirmed the printed room-size convention is unknown. Retained the original numbers in the register. On the ground drawing the 4.680 m arrow follows Bedroom 2's neighbour-side wall from the internal cross partition to the recessed rear face. At the corresponding model section the clear depth is about 5.24 m (18.485 minus 13.245). Through the deeper portion it is about 5.68 m. The shorter section still exceeds the inscription by roughly 0.56 m. A site distance between those same faces would settle which partition needs attention.
- **N-02 and N-04.** Removed the duplicated Terrace 02 return hidden inside the upper courtyard wall. Shortened the terrace beam at the court wall. Trimmed the lounge curb and the two rear hoods, joined the rooftop room corners face-to-face, cleared the stonework from the slab and parapet, and trimmed the straight garden bed against its curb. A pairwise scan of axis-aligned wall, interior, roof, floor, parapet and cream solids found a maximum penetration of 0.09 m at a Bedroom 1 wall/niche joint. Wall corners and frame glazing still meet. Named regression checks cover the repaired joins.
- **N-03.** The planter lintel belongs to the first-floor terrace. The whole model retains it above its two piers. The roof cut omits it, and the first-floor cut clips below it.
- **N-05 and N-06.** The neighbour already has front windows, columns and a balustrade. Rear photos establish a stepped party-side wall but provide little detail of the hidden house elevation. The side and rear remain schematic. The drawing-room label is at 0.18 m above the finished floor. Both the current point and the suggested alternative lie beneath the same 2.896 m soffit. A clear-room survey should sample below that soffit. The label position is usable as drawn.

### Code and verification

- **C-01 to C-04.** Wall construction validates the complete opening list before emitting solids. Renderer creation releases resources on failure and control setup can retry. The exterior camera maintains at least 0.40 m eye clearance at the active zoom and aspect. Backing-store sizes use 16-pixel steps with projection based on the displayed aspect.
- **C-05 to C-07.** The browser checks geometry placement, size, rotation and material against the lightmap. Editing a malformed saved palette starts with a clean surface map. Export writes the generated bounds to `docs/geometry-index.json` alongside the browser dimensions. It no longer rewrites the hand-edited photo register.
- **C-08 to C-10.** Pull requests run the fast suite. Main pushes, weekly jobs and manual runs also verify a full bake. The extractor handles tuple-valued camera tags and string GPS methods. The optional texture packer accepts HTTPS sources and checks redirect schemes.
- **Local checks.** Export produced 952 solids. All 32 Node tests passed, including the byte-for-byte GLB check. A second full bake reproduced the daylight map. Re-extracting all 167 images reproduced their registered file and EXIF fields. Chrome with software WebGL rendered the street, garden and right-front views and all three floor cuts from the offline page. A forced fifth-program startup failure released all five programs and Retry rendered successfully. A separate setup failure recovered without duplicating the palettes. Orbit, zoom, small resize and saving over a malformed finish entry were exercised in the browser. No physical phone, hardware GPU or hosted CI run was verified in this pass.

## 11. Owner correction to F-05, 2 December 2026

The sill and canopy of the upper front bathroom window meet the blue side of a projecting wall on their right. The street-facing end of the same wall is painted red. This owner clarification resolves the junction left open in sections 3 and 10. The original September road frame and November garden photograph support the distinction between the two faces.

The shared model now uses one projecting masonry solid with a face-specific finish. The jamb, sill, canopy and roof guard meet its inner face. The front door retains its clearance. The estimated wall projection is 0.65 m from the bathroom facade, compared with 0.35 m for the canopy. Reference values are in `dimensions.frontTower` and `dimensions.frontBathroom`. The tower recess depth remains unknown.
