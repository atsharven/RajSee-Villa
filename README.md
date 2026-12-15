
# RajSee Villa

Open [index.html](index.html) in a browser to explore the existing villa, floor cutaways and roof. The landing page opens on the interactive planning model. Choose a floor in **Floor selection** or use **Expand view** for a larger drawing. The viewer runs offline. Drag to orbit, scroll or pinch to zoom, and choose **Top plan** for a straight-down view. **Neighbour side** hides the boundary walls for a clear elevation. The **Boundary walls** checkbox brings them back.

The floor buttons, boundary and room names carry across to **Realistic view**. Hover to identify a model part. In Realistic, click a villa surface to try a material sample, then adjust its colour or roughness. **Save view as PNG** exports the current camera and lighting for a side-by-side comparison. Choose a whole-villa camera to see the street, garden or rooms, or select a floor for an overhead or angled cutaway. Open **Compare site photo** to check the camera against the original while editing. **Warm chalk · white frames** is a renovation palette with tan stone and charcoal metalwork. Choose **Garden from the balcony** to compare the grass study with existing soil. **Ultra** increases image and shadow resolution. Realistic loads on demand and runs offline. [Realistic view and research](docs/realistic-view.md)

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

Regenerate the GLB after changing geometry or the base palette. Run `node tools/bake-light.cjs` after changing geometry, scene context or sunlight. The tests compare the export to the committed file and check the geometry, openings and finish overrides.

[Editable GLB](assets/rajsee-villa.glb) · [Exterior sheet](assets/existing-villa.png) · [Floor cutaways](assets/existing-floor-cutaways.png)
