# RajSee Villa

Open [the viewer](index.html) directly in a browser. It runs offline. The starting view contains the house, both staircases, the court, terraces, roof structures, garden and compound walls in plain colours. Choose a floor to see a cut at 1.22 m above it. **Top plan** looks straight down. Drag or use the arrow keys to orbit, and use the wheel, pinch or zoom buttons to move closer. **Neighbour side** hides the boundary walls so you can inspect the elevation. Use the checkbox to show them again.

The original plan, photographs and the owner's observations describe the existing house. The screened rear door probably opens into Bedroom 2. The boundary offsets, wall and slab thicknesses, stair geometry and floor heights are approximate. Check site dimensions before setting out work. [Photo evidence and open measurements](docs/existing-condition-review.md) · [Original drawing](assets/Photos%20Ansal%20A%2060/Map%20Ansal%20A-60.pdf)

## Planning files

- [Editable 3D model](assets/rajsee-villa.glb)
- [Exterior and rear access](assets/existing-villa.png)
- [Ground and first-floor cutaways](assets/existing-floor-cutaways.png)

## Editing the model

`src/model.js` describes the villa in metres. X increases from the side road toward the neighbour, Y is height and Z increases from front to rear. `src/model-data.js` holds the floor levels and room labels. The helpers in `src/model-kit.js` build walls with openings, decks around voids and repeated parts.

`src/geometry.js` supplies the closed meshes and floor sections. `src/renderer.js` draws them, and `src/viewer.js` connects the controls, labels and reference images. The viewer and GLB exporter use the same solids.

## Trying finishes

Use the **Finishes** menu to switch between the base model, photo colours and a sample warm stone palette. Each choice uses the same geometry and camera. The GLB download always uses the base palette. Add a named entry to `choices` in [`src/finishes.js`](src/finishes.js) to try another scheme. Set only the surface keys you want to change.

```js
limewash: {
  name: "Limewash study",
  colors: { wall: "#e0d9cc", parapet: "#e0d9cc", red: "#61574d" }
},
```

These studies show solid colours. Surface grain, sheen and photo lighting are outside the current preview.

## Export and checks

Use Node.js 22 or later to regenerate the GLB and check a change. No package installation is needed.

```sh
node tools/export-model.cjs
node --test tests/model.test.cjs
```

The checks compare the committed GLB with the source, inspect mesh closure, trace the room envelopes and verify the floor joints and planned openings. The supplied source files live in `assets/Photos Ansal A 60/`.
