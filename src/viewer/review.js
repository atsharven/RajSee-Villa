// Measurements are optional and never part of the exported geometry.
(() => {
  const { get } = RajSee.controls;
  const measures = document.createElementNS("http://www.w3.org/2000/svg","svg");
  measures.id = "measure-lines";
  get("model").after(measures);
  const { first, roof } = RajSee.data.levels;
  const hall = RajSee.dimensions.hallOpening;
  const lines = {
    villa: [[[1.79,0,1.1],[1.79,hall.height,1.1],"reported"], [[11.83,0,0],[11.83,first,0]], [[11.83,first,0],[11.83,roof,0]]],
    ground: [[[1.79,.1,1.1],[1.79+hall.width,.1,1.1],"reported"], [[7.6,.1,13.245],[7.6,.1,18.485],"disputed"]],
    first: [[[4.525,first,-.33],[8.5,first,-.33]], [[6.8,first,15.955],[6.8,first,18.69],"disputed"], [[3.4,first,17.2],[3.4,first,18.92],"disputed"]],
    roof: [[[1.175,roof,1.05],[8.42,roof,1.05]], [[11.825,roof,-.08],[11.825,roof,13.655]]]
  };
  RajSee.drawMeasures = (project,view) => {
    if (!get("measure").checked) {
      if (measures.hasChildNodes()) measures.replaceChildren();
      return;
    }
    const placed = [];
    let markup = "";
    for (const [a,b,basis="estimate"] of lines[view]) {
      const [x,y] = project(a), [u,v] = project(b);
      if (Math.hypot(x-u,y-v)<26) continue;
      const mx=(x+u)/2, my=(y+v)/2;
      if (placed.some(b=>Math.abs(mx-b.x)<106 && Math.abs(my-b.y)<34)) continue;
      placed.push({x:mx,y:my,w:52,h:16});
      const value = Math.hypot(...a.map((n,i)=>n-b[i])).toFixed(3);
      const color = {reported:"#236549", estimate:"#28486a", disputed:"#9e4224"}[basis];
      markup += '<path stroke="white" stroke-width="2" d="M'+x+' '+y+'L'+u+' '+v+'"/>'+
        '<g transform="translate('+(x+u)/2+' '+(y+v)/2+')"><rect x="-52" y="-16" rx="5" width="104" height="32" fill="'+color+'"/>'+
        '<text text-anchor="middle" fill="white" y="-2">'+value+' m<tspan x="0" dy="13">'+basis+'</tspan></text></g>';
    }
    measures.innerHTML = markup;
    return placed;
  };

  const live = get("real-camera"), select = get("reference-view");
  const dialog = get("review-dialog"), pair = dialog.querySelector(".pair");
  const overlay = get("show-wipe"), wipe = get("wipe");
  function showMatch() {
    const camera = RajSee.adv.scene.cameras[select.value];
    const image = RajSee.captureMatch(camera);
    if (!image) return dialog.close();
    const url = "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(camera.photo);
    get("real-reference").href = pair.children[0].src = url;
    pair.children[1].src = image;
    pair.style.setProperty("--aspect", camera.fit[0] / camera.fit[1]);
    if (!dialog.open) dialog.showModal();
  }
  get("compare-photo").onclick = () => {
    const { cameras } = RajSee.adv.scene;
    if (!select.length) {
      for (const option of live.options) {
        if (cameras[option.value].photo) select.add(new Option(option.text, option.value));
      }
    }
    const nearby = { front: "street", entry: "facade", roof: "lawn" };
    select.value = nearby[live.value] ?? live.value;
    showMatch();
  };
  select.onchange = () => {
    live.value = select.value;
    live.dispatchEvent(new Event("change"));
    showMatch();
  };
  overlay.onchange = () => {
    pair.classList.toggle("wipe", overlay.checked);
    wipe.hidden = !overlay.checked;
  };
  wipe.oninput = () => pair.style.setProperty("--split", wipe.value + "%");
  get("close-photo").onclick = () => dialog.close();
})();
