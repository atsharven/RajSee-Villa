const test = require("node:test");
const assert = require("node:assert/strict");
require("../tools/export-model.cjs");
require("../src/model/sections.js");

const { model, viewParts } = RajSee;
const ground = model.parts.filter(part => part.level === "ground");
const named = name => ground.filter(part => part.name === name);
const end = (part, axis) => part.p[axis] + part.s[axis];
const near = (a, b) => Math.abs(a - b) < 0.00001;
const contains = (part, point) => point.every((coordinate, axis) =>
  coordinate > part.p[axis] && coordinate < end(part, axis));
const at = (name, ...point) => named(name).some(part => contains(part, point));

test("Ground-floor beams sit below the slab and leave the lounge opening clear", () => {
  const [lobby] = named("Lobby ceiling beam");
  const [kitchen] = named("Kitchen ceiling beam");
  for (const beam of [lobby, kitchen]) {
    assert.ok(near(end(beam, 1), model.levels.groundCeiling));
    assert.ok(beam.p[1] > 2.7);
    assert.ok(!viewParts(model.parts, "ground").includes(beam));
  }
  const loungeFront = model.parts.find(part => part.name === "Lounge guard side rail").p[2];
  assert.ok(near(end(lobby, 2), loungeFront));
  assert.ok(at("Kitchen ceiling beam", 9.8, 3, 12.9));
  assert.ok(!at("Kitchen ceiling beam", 9.8, 3, 14.5));
});

test("The kitchen vent and stone returns preserve the room openings", () => {
  assert.ok(at("Kitchen high vent glass", 11.25, 2.7, 10.375));
  assert.ok(!at("Kitchen high vent wall bay", 11.25, 2.7, 10.375));
  assert.ok(at("Kitchen high vent wall bay", 11.25, 2.2, 10.375));
  assert.ok(at("Kitchen high vent wall bay", 11.25, 3, 10.375));

  const returns = named("Kitchen rear window counter return");
  const worktops = named("Kitchen worktop");
  assert.equal(returns.length, 2);
  for (const piece of returns) {
    assert.ok(worktops.some(side =>
      (near(end(side, 0), piece.p[0]) || near(side.p[0], end(piece, 0))) &&
      near(end(side, 2), end(piece, 2)) && near(end(side, 1), end(piece, 1))));
  }
  assert.ok(!at("Kitchen rear window counter return", 10, 0.82, 15.2));
  assert.ok(at("Kitchen worktop backsplash", 8.456, 1.12, 14));
  assert.ok(at("Kitchen worktop backsplash", 11.668, 1.12, 14));
  assert.ok(!at("Kitchen worktop backsplash", 8.456, 1.12, 12.25));
  assert.equal(named("Kitchen backsplash dark border").length, 4);
});

test("Photographed courtyard sashes and lobby door fit their existing openings", () => {
  const diningSash = named("Dining glazed court opening sash");
  const bedroomSash = named("Bedroom 1 court entry sidelight sash");
  const diningRoadBayEnd = 1.58 + (4.56 - 1.58) * RajSee.dimensions.diningGlazing.leftShare;
  assert.equal(diningSash.length, 4);
  assert.ok(diningSash.every(part => part.p[0] > 1.58 && end(part, 0) < diningRoadBayEnd && end(part, 1) < 2.10));
  assert.equal(bedroomSash.length, 4);
  assert.ok(bedroomSash.every(part => part.p[1] > 0.76 && end(part, 1) < 2.03));
  assert.equal(named("Courtyard side door jamb").length, 2);
  assert.ok(named("Courtyard side door jamb").every(part =>
    part.p[1] === 0 && near(end(part, 1), RajSee.dimensions.courtSideDoor.head)));
  assert.ok(at("Bedroom 2 lobby door", 5.3, 1.4, 13.17));
  assert.ok(!at("Bedroom 2 lobby wall", 5.3, 1.4, 13.17));
  assert.ok(at("Bedroom 1 bathroom jamb", 3.02, 1.4, 14.875));
  assert.ok(at("Bedroom 1 bathroom lintel", 3.4, 2.13, 14.875));
  assert.ok(!at("Ground toilet 1 partition", 3.4, 1.4, 14.875));
});

test("The photographed ensuite and kitchen finishes are independent of furniture studies", () => {
  assert.ok(named("Kitchen worktop backsplash").every(p => p.material==="kitchen-tile"));
  const [seat] = named("Bedroom 1 bathroom WC seat"), [vanity] = named("Bedroom 1 bathroom counter");
  assert.ok(seat.p[0] > 3 && end(seat,0) < 3.875 && seat.p[2] > 15);
  assert.ok(vanity.p[0] > end(seat,0) && near(end(vanity,0),4.675));
  for (const name of ["Bedroom 2 rear recess plinth","Bedroom 2 rear recess head"])
    assert.ok(end(named(name)[0],0) < 7.3);
});
