
# RajSee Villa

Open [index.html](index.html) offline. Planning starts with the whole villa. Choose a floor or viewpoint above the model. Drag to orbit and scroll or pinch to zoom. **Realistic** loads on demand and keeps your floor selection.

- **Design** changes the layout, palette, boundary and furnishings. In Realistic you can also change the garden and edit individual surface finishes.
- **Daylight** groups time, season and quality. High is the default on all devices. Choose 4K for a higher rendering budget.
- **Review** compares layouts, photos and floor plans, inspects part dimensions, saves configurations and exports rendered PNGs. **Files** opens the static drawings and GLB.

To inspect the first floor from inside, keep **Villa** selected in Realistic. Choose **Master bedroom toward balcony** or **Master bathroom**, then **Review → Match site photo**. Use **Balcony · outer border** for the street side. **First** isolates the floor as a cutaway. [Realistic view and research](docs/realistic-view.md)

The plan and site photos inform the layout. Floor heights, stairs, wall thicknesses and the plot enclosure are approximate. [Model notes and evidence](docs/existing-condition-review.md) · [Original plan](assets/Photos%20Ansal%20A%2060/Map%20Ansal%20A-60.pdf)

## Compare an entrance

1. Open **Realistic**, select **Villa** and choose **Front entrance and windows**.
2. Open **Design** and select **Ajmer · sandstone and graphite**. Try A for a fixed light beside a 6 ft slider, B for plaster infill or C for the full 110 in window zone. The current gate study is provisional. The original GLB remains the November layout.
3. Click the granite pier and try coffee or warm pearl under **Surface finishes**. **Compare layouts** keeps camera and lighting fixed. From the original view it compares A. From a proposal it compares that proposal with the original. Save the pair as a PNG or save settings by name. Named configurations restore the preset camera, not a free orbit.
4. **Entrance sizes** opens the [generated elevation](docs/window-renovation-study.svg). **Plan overlay** compares the floor drawings with current footprints. **Drawing display → Model dimensions** in Planning distinguishes reported, estimated and disputed spans. Select a solid to inspect its displayed dimensions and linked evidence where available.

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

## Try a finish

The **Finishes** menu compares solid colour palettes on the same geometry. Add an entry to `choices` in [finishes.js](src/model/finishes.js). Include only the surfaces you want to change.

```js
limewash: {
  name: "Limewash study",
  colors: { wall: "#e0d9cc", parapet: "#e0d9cc", red: "#61574d" }
},
```

## Export and verify

Use Node.js 22 or later. The export and checks use the standard library.

```sh
node tools/export-model.cjs
node --test
```

The exporter also redraws the entrance sheet from the study solids. Regenerate after changing geometry, studies or the base palette. The optional browser smoke check runs with `node tools/check-viewer.cjs` when Playwright is installed. Set `CHROME_PATH` for an existing Chromium executable. Run `node tools/bake-light.cjs` after changing geometry, scene context or sunlight. The tests compare the export to the committed file and check the geometry, openings and finish overrides.

[Editable GLB](assets/rajsee-villa.glb) · [Exterior sheet](assets/existing-villa.png) · [Floor cutaways](assets/existing-floor-cutaways.png)
