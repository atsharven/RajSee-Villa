const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext();
for (const file of [
  "model/dimensions", "model/data", "model/build", "model/ground", "model/first",
  "model/exterior", "model/villa", "model/finishes", "studies/variants"
]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../src", file + ".js"), "utf8"), context);
}
const { model, studies, finishes } = context.RajSee;
const base = model.parts;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + " vs " + expected);
const end = (part, axis) => part.p[axis] + part.s[axis];

test("The original view retains the model, and overlays preserve its lightmap indices", () => {
  assert.equal(studies.parts(base, "original"), base);
  for (const variant of ["current", "side", "infill", "wide"]) {
    const study = studies.parts(base, variant);
    base.forEach((part, index) => {
      assert.equal(study[index].name, part.name);
      assert.equal(study[index].p, part.p);
      assert.ok(!part.hiddenStudy);
    });
    assert.ok(study.slice(base.length).every(part => part.noBake && finishes.palette()[part.material]));
  }
});

test("The later condition leaves the front opening clear and fits the gate to the rear", () => {
  const current = studies.parts(base, "current").filter(part => !part.hiddenStudy);
  assert.ok(!current.some(part => /^Front gate (horizontal rail|upright)$/.test(part.name)));
  assert.ok(current.some(part => part.name === "Existing front door"));
  const rearGate = current.filter(part => part.name.startsWith("Provisional relocated gate"));
  const [left, right] = current.filter(part => part.name === "Provisional rear gate brick pillar");
  const rearWall = current.find(part => part.name === "Rear compound wall");
  near(Math.min(...rearGate.map(part => part.p[0])), end(left, 0));
  near(Math.max(...rearGate.map(part => end(part, 0))), right.p[0]);
  near(right.p[0] - end(left, 0), 3);
  near(rearWall.p[0], end(right, 0));
});

test("The three glazing proposals fit their assigned widths in the existing gross bay", () => {
  for (const [variant, span, extra] of [["side", 72, "Hall fixed sidelight panel"],
    ["infill", 72, "Hall plaster infill"], ["wide", 110, undefined]]) {
    const proposal = studies.parts(base, variant);
    assert.equal(proposal.find(part => part.name === "Existing front glazing").hiddenStudy, true);
    assert.ok(proposal.some(part => part.name === "Illustrative front gate rail"));
    const additions = proposal.slice(base.length);
    const vent = additions.find(part => part.name === "Hall slider vent rail");
    const windowBase = additions.find(part => part.name === "Hall raised plaster base");
    const pier = additions.find(part => part.name === "Hall granite separating pier");
    const doorStiles = additions.filter(part => part.name === "Hall walnut entry door stile");
    near(vent.s[0], (span - 4) * 0.0254);
    near(windowBase.s[1] + 1.5 * 0.0254, 24 * 0.0254);
    near(pier.s[0], 9 * 0.0254);
    near(end(doorStiles[1], 0) - end(pier, 0), 43 * 0.0254);
    near(end(doorStiles[1], 0) - 1.79, 162 * 0.0254);
    if (extra) assert.ok(additions.some(part => part.name === extra));
    const panes = additions.filter(part => /^Hall (slider .* glass|independent mesh) sash panel$/.test(part.name));
    assert.equal(panes.length, 3);
    assert.ok(panes.every((part, index) => index === 0 || end(panes[index - 1], 2) < part.p[2]));
  }
});

const overlaps = (a, b) => [0, 1, 2].every(axis =>
  Math.min(end(a, axis), end(b, axis)) - Math.max(a.p[axis], b.p[axis]) > 1e-8);

test("Granite faces meet at the jamb, head, sill and pier without intersecting", () => {
  for (const variant of ["side", "infill", "wide"]) {
    const granite = studies.parts(base, variant).slice(base.length).filter(part => part.material === "granite");
    const [plinth, sill, pier, windowJamb, doorJamb, windowHead, doorHead] = granite;
    granite.forEach((part, index) => {
      near(part.p[2], sill.p[2]);
      assert.ok(granite.slice(index + 1).every(next => !overlaps(part, next)));
    });
    near(end(plinth, 1), sill.p[1]);
    near(end(windowJamb, 0), sill.p[0]);
    near(end(windowJamb, 0), windowHead.p[0]);
    near(end(sill, 0), pier.p[0]);
    near(end(windowHead, 0), pier.p[0]);
    near(end(pier, 0), doorHead.p[0]);
    near(end(doorHead, 0), doorJamb.p[0]);
    near(end(doorHead, 1), end(doorJamb, 1));
  }
});

test("Existing bathroom and optional kitchen details respect openings and circulation", () => {
  const study = studies.furniture();
  assert.ok(study.every(part => part.noBake && finishes.palette()[part.material]));
  const bathroom = base.filter(p => p.name.startsWith("Master bath ") && !p.name.endsWith("wall tile"));
  const floor = model.levels.first;
  const window = { p: [9.4, floor + 0.78, 0.08], s: [1.75, 1.47, 0.91] };
  const entrance = { p: [9.625, floor, 2.33], s: [0.925, 2.15, 0.975] };
  for (const part of bathroom) {
    assert.equal(part.level, "first");
    assert.ok(part.p[0] >= 8.555 && end(part, 0) <= 11.675);
    assert.ok(part.p[2] >= 0.08 && end(part, 2) <= 3.195);
    assert.ok(part.p[1] >= floor);
    assert.ok(!overlaps(part, window) && !overlaps(part, entrance), part.name);
  }
  assert.equal(bathroom.filter(part => part.name.endsWith("basin rim")).length, 2);
  assert.ok(bathroom.some(part => part.name.endsWith("tub base")));
  assert.ok(bathroom.some(part => part.name.endsWith("WC seat")));
  const tub = bathroom.find(p=>p.name.endsWith("tub base"));
  assert.ok(tub.s[2] > tub.s[0] && end(tub,0) < window.p[0]);
  assert.ok(bathroom.find(p=>p.name.endsWith("WC seat")).p[0] > 10.55);
  assert.ok(!study.some(p=>p.name.includes("master bathroom")));
  const kitchen = study.filter(part => part.name.startsWith("Study kitchen "));
  assert.ok(kitchen.some(part => part.name.endsWith("backsplash")));
  assert.ok(kitchen.some(part => part.name.endsWith("cabinet panel")));
  assert.ok(kitchen.every(part => !base.some(existing => existing.level === "ground" && overlaps(part, existing))), "Finish detail must clear the base geometry");
});
