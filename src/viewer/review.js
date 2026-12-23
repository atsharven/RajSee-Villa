// Offline comparisons use the active geometry. Photo originals load only on request.
(() => {
  const get = id => document.getElementById(id);
  const { variant, realistic, showPanel } = RajSee.controls;
  const dialog = get("review-dialog"), tools = get("review-tools");
  const picked = get("picked-part"), partName = picked.querySelector("span");
  const partDetails = get("part-details"), editPicked = get("edit-picked");
  const url = name => "assets/Photos%20Ansal%20A%2060/" + encodeURIComponent(name);
  tools.innerHTML = `
    <button type="button" id="overlay">Plan overlay</button><button type="button" id="entry-study">Entrance sizes</button>
    <button type="button" id="compare-layout">Compare layouts</button><button type="button" id="compare-photo">Match site photo</button>`;
  function open(title, html) {
    dialog.innerHTML = `<header><h2 id="review-title">${title}</h2><button type="button" class="icon-button" aria-label="Close"><svg class="icon" aria-hidden="true"><use href="#icon-close"/></svg></button></header>${html}`;
    dialog.setAttribute("aria-labelledby","review-title");
    dialog.querySelector("button").onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
  }
  dialog.onclose = () => dialog.replaceChildren();

  picked.onclick = () => {
    showPanel("review");
    partDetails.open = true;
    partDetails.querySelector("summary").focus();
  };
  editPicked.onclick = () => {
    showPanel("design");
    const finishPanel = document.querySelector(".finish-panel");
    finishPanel.open = true;
    finishPanel.querySelector("summary").focus();
  };
  function clearPart() {
    get("evidence").textContent = "Select a part for dimensions and evidence.";
    picked.hidden = editPicked.hidden = true;
  }
  for (const field of [variant,RajSee.controls.floors,RajSee.controls.furnished,get("boundary")]) {
    field.addEventListener("change", clearPart);
  }
  new MutationObserver(clearPart).observe(get("planning"), { attributes:true, attributeFilter:["hidden"] });

  // Dimension lines use model endpoints. Printed discrepancies remain visible in the overlay.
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
    const placed = [];
    measures.replaceChildren();
    if (!get("measure").checked) return;
    for (const [a,b,basis="estimate"] of lines[view]) {
      const [x,y] = project(a), [u,v] = project(b);
      if (Math.hypot(x-u,y-v)<26) continue;
      const mx=(x+u)/2, my=(y+v)/2;
      if (placed.some(b=>Math.abs(mx-b.x)<106 && Math.abs(my-b.y)<34)) continue;
      placed.push({x:mx,y:my,w:52,h:16});
      const value = Math.hypot(...a.map((n,i)=>n-b[i])).toFixed(3);
      const color = {reported:"#236549", estimate:"#28486a", disputed:"#9e4224"}[basis];
      measures.innerHTML += '<path stroke="white" stroke-width="2" d="M'+x+' '+y+'L'+u+' '+v+'"/>'+
        '<g transform="translate('+(x+u)/2+' '+(y+v)/2+')"><rect x="-52" y="-16" rx="5" width="104" height="32" fill="'+color+'"/>'+
        '<text text-anchor="middle" fill="white" y="-2">'+value+' m<tspan x="0" dy="13">'+basis+'</tspan></text></g>';
    }
    return placed;
  };

  const links = [
    [/Hall (slider|granite|door|walnut|fixed|independent|above|horizontal|raised|plaster)/, "hallOpening"], [/Front balcony|Master balcony|Master front window|Balcony drain/, "balcony"], [/Master bath|Upper front extractor/, "masterBath"], [/Master side|Master bay/, "masterBay"],
    [/Front stone/, "frontStone"], [/Upper front/, "frontBathroom"],
    [/Existing front|Entrance sidelight|Front hall wall/, "hallOpening"],
    [/Existing right|Right opening/, "rightDoor"], [/Terrace 02/, "terrace02"],
    [/Rear spiral|Rear stair/, "spiral"], [/Main stair/, "stairs"],
    [/Kitchen/, "kitchen"], [/Dining glazed/, "diningGlazing"],
    [/Upper courtyard/, "upperCourtWindows"], [/Courtyard/, "court"],
    [/Front gate/, "historicGate"], [/Rear boundary rail/, "rearRail"],
    [/boundary|compound wall/i, "boundary"], [/Roof guard/, "roofGuard"],
    [/Rooftop|Tank/i, "roofHead"], [/Landing/, "landing"]
  ];
  RajSee.reviewPart = ({ name, part, material }) => {
    partName.textContent = name;
    picked.hidden = false;
    editPicked.hidden = get("realistic").hidden || !Object.hasOwn(RajSee.adv.surfaces.names, material);
    const key = links.find(([pattern]) => pattern.test(name))?.[1];
    const [basis, ...photos] = RajSee.evidence[key] ?? [];
    const proposal = part.noBake;
    const info = get("evidence");
    const parts = RajSee.studies.parts(RajSee.model.parts,variant.value);
    const count = [...parts,...(RajSee.controls.furnished.checked ? RajSee.studies.furniture() : [])].filter(p => !p.hiddenStudy && p.material === material).length;
    info.innerHTML = `<strong>${name}</strong><br>Displayed box · ${part.s.map(n=>Math.round(n*1000)).join(" × ")} mm
      <br>${material} · ${count} villa solids with this material<br>
      <b class="${!proposal && basis?.startsWith("family") ? "reported" : ""}">${proposal ? "Illustrative detail" : basis ? "Related evidence · "+basis : "Provisional geometry"}</b>
      ${photos.map((file,i)=>`<a target="_blank" rel="noopener" href="${url(file)}">Photo ${i+1}</a>`).join(" ")}`;
  };
  // Coordinates on reduced drawing sheets. Separate X and Z scales ignore the distorted plot outline.
  const sheets = {
    ground: [483,700,113,614,28.9,29.8,"Bedroom 2 · 5.240 m clear at recess vs 4.680 m printed (+560 mm)."],
    first: [483,765,61,691,34.1,34.85,"Rear service room and Toilet 04 · both about 220 mm deeper than printed."],
    roof: [483,751,44,690,34.9,34.8,"Roof footprint is approximate. Check the stair-head room and court setback."]
  };
  function plan(level) {
    const [w,h,x,y,sx,sz,note] = sheets[level];
    const parts = RajSee.studies.parts(RajSee.model.parts,variant.value);
    const rects = RajSee.viewParts(parts.filter(p=>!p.hiddenStudy),level)
      .filter(p => p.name !== "Front balcony soffit" && !p.deck && !p.yaw && !p.tilt && p.s[1]>.15 && !p.overhead)
      .map(({p,s,material}) => {
        const color = ["glass","door","front-door","upvc"].includes(material) ? "#bd511c" : "#057e85";
        return `<rect x="${p[0]}" y="${p[2]}" width="${s[0]}" height="${s[2]}" fill="${color}"/>`;
      }).join("");
    open("Drawing overlay", `<div class="sheet">
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Original drawing with model footprints">
      <image href="assets/plan-${level}.png" width="${w}" height="${h}"/>
      <g id="trace" transform="translate(${x} ${y}) scale(${sx} -${sz})" opacity=".7">${rects}</g></svg>
      <div><label>Drawing <select id="sheet-level"><option value="ground">Ground floor</option><option value="first">First floor</option><option value="roof">Roof</option></select></label>
      <label>Model opacity <input id="trace-opacity" type="range" value="70"></label>
      <p>Teal shows model solids. Orange marks doors and glazing. Black is the original drawing.</p>
      <p><b>${note}</b></p><p>Approximate registration. Printed dimensions may use different wall faces. The owner confirmed there is no lift.</p></div></div>`);
    get("sheet-level").value = level;
    get("sheet-level").onchange = e => plan(e.target.value);
    get("trace-opacity").oninput = e => get("trace").setAttribute("opacity",e.target.value/100);
  }
  get("overlay").onclick = () => plan(RajSee.controls.view==="villa" ? "ground" : RajSee.controls.view);
  get("entry-study").onclick = () => open("Hall entrance",`<img class="elevation" src="docs/window-renovation-study.svg" alt="Dimensioned entrance options with a shared floor line and a 24 inch sill">`);

  async function compare(photo) {
    if (get("realistic").hidden && !get("view-mode").hidden) {
      await realistic.open();
    }
    const camera = RajSee.adv?.scene?.cameras[get("real-camera").value];
    const original = variant.value==="original";
    const other = original ? "side" : variant.value;
    if (get("realistic").hidden || !get("real-status").hidden) {
      open("Realistic view unavailable", "<p>Load Realistic before comparing views.</p>");
      return;
    }
    if (photo && (!camera?.photo || RajSee.controls.view!=="villa")) {
      open("Select a site view", "<p>Choose a fitted camera for a photo comparison.</p><div id=fit-views></div>");
      for (const [key,preset] of Object.entries(RajSee.adv.scene.cameras)) {
        if (!preset.fit) continue;
        const button = document.createElement("button");
        button.textContent = preset.label;
        button.onclick = () => {
          RajSee.controls.selectView("villa");
          get("real-camera").value = key;
          get("real-camera").dispatchEvent(new Event("change"));
          compare(true);
        };
        get("fit-views").append(button);
      }
      return;
    }
    const a = photo ? url(camera.photo) : RajSee.captureView("original");
    const b = RajSee.captureView(photo ? variant.value : other, photo);
    if (!a || !b) return;
    const title = id => variant.querySelector('option[value="'+id+'"]').textContent;
    const left = photo ? camera.photo : title("original"), right = title(photo ? variant.value : other);
    const wipe = !photo || camera.fit;
    open(photo ? "Site comparison" : "Layout comparison",`
      <div class="pair"><img alt="Reference" src="${a}"><img alt="Model" src="${b}"></div>
      <p>${left} &nbsp; / &nbsp; ${right}</p>
      ${wipe ? '<label>Reveal reference <input id="wipe" type="range" value="50"></label>' : ""}
      <p>${photo ? (camera.fit ? "Fitted preset at photo aspect. Alignment is approximate, especially in the courtyard." : "Approximate viewpoints. The source photo and live camera may differ.") :
        "Same camera, palette, exposure and garden. Only the layout changes."}</p>
      ${photo ? "" : '<button id="export-pair">Save comparison PNG</button>'}`);
    const pair = dialog.querySelector(".pair"), [first,last] = pair.children;
    if (wipe) {
      pair.classList.add("wipe");
      const [width,height] = photo ? camera.fit : [get("real-canvas").width, get("real-canvas").height];
      pair.style.aspectRatio = width + "/" + height;
      pair.style.setProperty("--pair-aspect", width / height);
      get("wipe").oninput = e => pair.style.setProperty("--split", e.target.value+"%");
    }
    if (!photo) get("export-pair").onclick = async () => {
      await Promise.all([first.decode(),last.decode()]);
      const c = document.createElement("canvas"), ctx = c.getContext("2d");
      const w = Math.min(2048,first.naturalWidth), h = Math.round(w*first.naturalHeight/first.naturalWidth);
      c.width = 2*w; c.height = h+54;
      ctx.fillStyle="#192e39"; ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle="white"; ctx.font="20px sans-serif";
      for (const [i,image] of [first,last].entries()) {
        ctx.drawImage(image,i*w,54,w,h);
        ctx.fillText(i ? right : left, i*w+12,34,w-24);
      }
      const link = document.createElement("a");
      link.href = c.toDataURL(); link.download = "RajSee-"+other+"-comparison.png"; link.click();
    };
  }
  get("compare-layout").onclick = () => compare(false);
  get("compare-photo").onclick = () => compare(true);
})();
