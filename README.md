# RajSee Villa

Open [index.html](index.html) directly. The viewer works offline. **Planning** opens the villa immediately, and **Realistic** loads its lighting and materials on demand. Both modes share **Villa**, **Ground**, **First** and **Roof**.

- Use the camera menu or its arrows. Drag to orbit or look around. Scroll or pinch to zoom. Shift-drag, right-drag or use two fingers to pan an orbit view. Reset returns to the selected camera. With the canvas focused, use the arrow keys, +/− and Home.
- Open **View settings** for boundary walls, room names, part names, Planning dimensions and downloads. PNG saves the rendered model without interface overlays. The GLB always contains the complete base model.
- In **Realistic**, use the sun control for time of day. Choose the season, garden surface and quality in **View settings**. High is the default. 4K raises the rendering budget.
- For a room view, keep **Villa** selected in **Realistic**. Try **Master balcony**, **Master side bay** or **Kitchen**. **Compare photo** opens a matched pair. Select a room or exterior, then enable **Overlay** to slide between the two. [Realistic view notes](docs/realistic-view.md)

The plan and site photos inform the layout. Floor heights, stairs, wall thicknesses and the plot enclosure are approximate. [Model notes and evidence](docs/existing-condition-review.md) · [Original plan](assets/Photos%20Ansal%20A%2060/Map%20Ansal%20A-60.pdf)

## Using the photo reference

Open the [photo and dimension reference](docs/photo-reference.json) and search for a filename, area or part name. A photo’s optional `dimensionEvidence` records the specific count, proportion or conflict it shows. Other dimension links provide visual context. GPS is recorded as tag presence and positioning method. Each image records its original file fingerprint, embedded camera data, visible features, interpreted viewpoint and uncertainties. For example, look up `IMG20261103114816.jpg`, follow `masterBay` to the modelled floor-to-sill height and projection, then compare the short return in `Iphone Front left.jpeg`.

Edit a registered value in `dimensions` with its measurement basis and endpoints. `plan` preserves written drawing dimensions and known conflicts. [The generated geometry index](docs/geometry-index.json) gives the calculated bounds of every solid in metres, including trim and repeated panes. The exporter refreshes that index and the compact offline browser input. It leaves photo observations under the original filenames. To inspect one file’s embedded metadata again, run `python tools/photo-metadata.py "path/to/photo.jpg"` with Pillow installed.

## Where to make a change

| Change | File |
| --- | --- |
| Ground rooms, doors and courtyard | [src/model/ground.js](src/model/ground.js) |
| Upper rooms, landing and terraces | [src/model/first.js](src/model/first.js) |
| Roof structures, facade and grounds | [src/model/exterior.js](src/model/exterior.js) |
| Footprints, slabs, stairs and model assembly | [src/model/villa.js](src/model/villa.js) |
| Registered dimensions and their evidence | [docs/photo-reference.json](docs/photo-reference.json) |
| Derived levels and room labels | [src/model/data.js](src/model/data.js) |
| Renovation layouts and optional fixtures | [src/studies/variants.js](src/studies/variants.js) |
| Colour and finish studies | [src/model/finishes.js](src/model/finishes.js) |
| Display cuts for both renderers | [src/model/sections.js](src/model/sections.js) |
| Controls and WebGL drawing | [src/viewer/](src/viewer/) |
| Realistic cameras, materials and lighting | [src/advanced/](src/advanced/) |

Coordinates are in metres. X runs from the side road toward the neighbour, Y is height, and Z runs from the front toward the rear. Use the wall, deck and repeat helpers in [src/model/build.js](src/model/build.js). A wall opening specifies the start, end, sill and head along the wall.

The viewer uses the model scripts listed in `index.html` as classic scripts so a browser can open the file directly. The exporter loads the same model and unit meshes.

## Renovation studies

The viewer shows the base villa. The [entrance options](docs/window-renovation-study.svg), [layout studies](src/studies/variants.js) and [palette data](src/model/finishes.js) remain available separately. The page leaves prior saved configurations and finish edits in browser storage untouched.

## Export and verify

Use Node.js 22 or later. The export and checks use the standard library.

```sh
node tools/export-model.cjs
node --test
```

The exporter also redraws the entrance sheet from the study solids. Regenerate after changing geometry, studies or the base palette. The optional browser smoke check runs with `node tools/check-viewer.cjs` when Playwright is installed. Set `CHROME_PATH` for an existing Chromium executable. Run `node tools/bake-light.cjs` after changing geometry, scene context or sunlight. The tests compare the export to the committed file and check the geometry, openings and finish overrides.

[Editable GLB](assets/rajsee-villa.glb) · [Exterior sheet](assets/existing-villa.png) · [Floor cutaways](assets/existing-floor-cutaways.png)
