// Linear lighting, followed by highlight rolloff and sRGB encoding.
RajSee.adv.shaders = (() => {
  const header = "precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray;\n";
  const meshVS = header + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in float aMaterial;
layout(location=3) in vec2 aLightmap;
uniform mat4 uVP;
out vec3 vW, vNormal;
out vec2 vLightmap;
flat out int vMaterial;
void main() {
  vW = aPos;
  vNormal = aNormal;
  vMaterial = int(aMaterial);
  vLightmap = aLightmap;
  gl_Position = uVP * vec4(aPos, 1.);
}`;
  const depthVS = header + `
layout(location=0) in vec3 position;
uniform mat4 uVP;
void main() { gl_Position = uVP * vec4(position, 1.); }`;
  const depthFS = header + "void main() {}";
  const fullVS = header + `
out vec2 vUV;
void main() {
  vUV = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUV * 2. - 1., 1., 1.);
}`;
  // shared by sky and surfaces
  const skyCommon = `
uniform vec3 uHor, uZen, uGnd, uSunDir, uSunCol; uniform float uSunOn;
vec3 sky(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(h,.45));
  if(d.y<0.) c=mix(uHor,uGnd,1.-exp(d.y*14.));
  float mu=max(dot(d,uSunDir),0.);
  return c+uSunCol*(pow(mu,6.)*.12+pow(mu,48.)*.35)*uSunOn;
}`;

  const noise = `
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+7.1; a*=.5; } return s; }`;

  const toneMapping = `
vec3 toneMap(vec3 c) {
  // Luminance compression follows Khronos PBR Neutral's highlight shoulder.
  float peak = max(c.r, max(c.g, c.b));
  if (peak <= .76) return c;
  float compressed = 1. - .0576 / (peak - .52);
  return mix(c * (compressed / peak), vec3(compressed), 1. - 1. / (1. + .15 * (peak - compressed)));
}
`;
  // The 8-bit target stores display-range linear colour in an sRGB attachment.
  const sceneOutput = toneMapping + `
uniform float uOutputExposure, uStudio;
vec3 outputLight(vec3 light) {
  if (uOutputExposure == 0.) return light;
  return mix(toneMap(light * uOutputExposure), clamp(light,0.,1.), uStudio);
}`;
  const skyFS = header + skyCommon + noise + sceneOutput + `
uniform vec3 uCamFwd, uCamRight, uCamUp; uniform vec2 uTan;
in vec2 vUV; out vec4 o;
void main(){
  vec2 q=vUV*2.-1.; vec3 d=normalize(uCamFwd+uCamRight*q.x*uTan.x+uCamUp*q.y*uTan.y);
  vec3 c=sky(d); float mu=dot(d,uSunDir);
  if(d.y>.015){                                  // one flat cloud layer, lit from the sun side
    vec2 cp=d.xz/(d.y+.12)*.55+vec2(.76,0.);
    float dens=smoothstep(.46,.72,fbm(vec3(cp*1.3,3.))*.75+fbm(vec3(cp*4.,9.))*.25);
    float fade=smoothstep(.015,.22,d.y);
    float sunSide=pow(max(mu,0.),3.);
    vec3 cc=(uZen*.9+uHor*.7)+uSunCol*uSunOn*(.35+1.6*sunSide);
    cc*=mix(.62,1.,smoothstep(.5,.85,fbm(vec3(cp*2.2,5.))));
    c=mix(c,cc,dens*fade*.32);
  }
  c+=uSunCol*uSunOn*20.*smoothstep(.99994,.999975,mu)*step(-.02,d.y);
  o=vec4(outputLight(c),1.);
}`;

  const pbr = `
const float PI=3.14159265;
float D_GGX(float NoH,float a){ float a2=a*a, d=NoH*NoH*(a2-1.)+1.; return a2/(PI*d*d); }
float V_Smith(float NoV,float NoL,float a){ float a2=a*a; float gv=NoL*sqrt(NoV*NoV*(1.-a2)+a2); float gl=NoV*sqrt(NoL*NoL*(1.-a2)+a2); return .5/(gv+gl+1e-5); }
vec3 F_Schlick(vec3 f0,float u){ return f0+(1.-f0)*pow(1.-u,5.); }
vec3 envBRDF(vec3 f0,float rough,float NoV){
  const vec4 c0=vec4(-1.,-.0275,-.572,.022), c1=vec4(1.,.0425,1.04,-.04);
  vec4 r=rough*c0+c1; float a004=min(r.x*r.x,exp2(-9.28*NoV))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a004+r.zw;
  return f0*ab.x+ab.y;
}
uniform vec3 uSH[9];
vec3 shIrradiance(vec3 n){
  const float c1=.429043,c2=.511664,c3=.743125,c4=.886227,c5=.247708;
  return c1*uSH[8]*(n.x*n.x-n.y*n.y)+c3*uSH[6]*n.z*n.z+c4*uSH[0]-c5*uSH[6]
    +2.*c1*(uSH[4]*n.x*n.y+uSH[7]*n.x*n.z+uSH[5]*n.y*n.z)+2.*c2*(uSH[3]*n.x+uSH[1]*n.y+uSH[2]*n.z);
}`;


  const meshFS = (count, floor, woodFloor, leaf, accent, interior, clip) => header + skyCommon + noise + pbr + sceneOutput + `
uniform vec4 uMatA[${count}], uMatB[${count}];
uniform mat4 uSunVP;
uniform vec3 uCam, uSunE;
uniform float uShadowTexel, uDetails, uReflectionHeight;
uniform vec4 uClip;
uniform int uLightSlot;
uniform float uLightBlend;
uniform vec2 uReflectionPixel, uSceneSize;
uniform sampler2DShadow uShadow;
uniform sampler2D uLight, uReflection;
uniform sampler2DArray uDetailsMap;
in vec3 vW, vNormal;
in vec2 vLightmap;
flat in int vMaterial;
out vec4 o;

float shadow(vec3 wp, vec3 normal, float facing) {
  vec3 sc = (uSunVP * vec4(wp + normal * (.003 + .010 * (1. - facing)), 1.)).xyz * .5 + .5;
  if (any(lessThan(sc, vec3(0.))) || any(greaterThan(sc, vec3(1.)))) return 1.;
  float visibility = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    float weight = float((2 - abs(x)) * (2 - abs(y)));
    visibility += weight * texture(uShadow, vec3(sc.xy + vec2(x, y) * uShadowTexel * 1.2, sc.z - .00008));
  }
  return visibility / 16.;
}

vec2 surfaceUV(vec3 p, vec3 n) {
  vec3 a = abs(n);
  if (a.y >= max(a.x, a.z)) return p.xz;
  return a.x >= a.z ? p.zy : p.xy;
}
float joint(vec2 uv, vec2 pixel, vec2 halfWidth) {
  vec2 seam = abs(fract(uv - .5) - .5);
  pixel = max(pixel, vec2(.0001));
  vec2 coverage = clamp((min(seam + .5*pixel, halfWidth) - max(seam - .5*pixel, -halfWidth)) / pixel, 0., 1.);
  return max(coverage.x, coverage.y);
}

void main() {
  ${clip ? "if (dot(vec4(vW,1.),uClip) < 0.) discard;" : ""}
  vec4 a = uMatA[vMaterial], b = uMatB[vMaterial];
  if (vMaterial == ${interior}) {
    vec3 p = vW + vNormal*.01;
    ${RajSee.adv.surfaces.rooms.map(({key,min,max}) => {
      const id = RajSee.adv.surfaces.keys.indexOf(key);
      return `if (all(greaterThan(p,vec3(${min}))) && all(lessThan(p,vec3(${max})))) {
        a = uMatA[${id}]; b = uMatB[${id}];
      }`;
    }).join("\n")}
  }
  bool kitchenAccent = vNormal.x < -.99
    && all(greaterThan(vW, vec3(${RajSee.adv.surfaces.accentMin})))
    && all(lessThan(vW, vec3(${RajSee.adv.surfaces.accentMax})));
  if (kitchenAccent) { a = uMatA[${accent}]; b = uMatB[${accent}]; }
  float rough = a.a, metal = b.x;
  int pattern = int(b.y);
  bool leaf = vMaterial == ${leaf};
  vec3 base = a.rgb, n = normalize(vNormal), normal = n, view = normalize(uCam - vW);
  vec2 uv = surfaceUV(vW, n) / b.z;
  vec2 du = dFdx(uv), dv = dFdy(uv);
  vec3 px = dFdx(vW), py = dFdy(vW);
  float footprint = max(length(px),length(py));
  if (uDetails > 0.) {
    float mottling = vnoise(vW * 1.35);
    base *= .96 + .09*mottling;
    if (pattern == 1 && abs(n.y) < .25 && vMaterial != ${interior} && !kitchenAccent) {
      float wear = smoothstep(.67,.82,vnoise(vW*13.)*.65 + vnoise(vW*2.)*.35);
      base = mix(base, vec3(.34,.29,.21), wear * .07 * (1. - smoothstep(.02,.095,footprint)));
    }
    if (vMaterial == ${woodFloor} && pattern == 5 && abs(n.y) > .9) {
      // Sample each board at a different grain offset; preserve derivatives across joints.
      float course = floor(vW.x / .16);
      vec2 boardUV = vec2(vW.x / .16, vW.z / 1.18 + h21(vec2(course,7.)));
      float grain = h21(floor(boardUV));
      uv += vec2(grain * .67, h21(floor(boardUV) + 9.));
      vec2 footprint = (abs(px.xz) + abs(py.xz)) / vec2(.16,1.18);
      float seams = joint(boardUV, footprint, .0012 / vec2(.16,1.18)) * (1. - smoothstep(.15,.8,max(footprint.x,footprint.y)));
      base *= mix(.96,1.04,grain) * (1. - .22 * seams);
    }
    if (pattern == 5 && abs(n.y)<.1) {
      float along = abs(n.z)>.5 ? vW.x : vW.z;
      float grain = along*95. + vnoise(vec3(along*6.,vW.y*1.4,1.)) * 1.8;
      float visibleGrain = 1. - smoothstep(.003,.014,footprint);
      base *= mix(1., .75 + .51*vnoise(vec3(grain,vW.y*3.,1.)), visibleGrain);
    }
    if (b.w > 0.) {
      float layer = (b.w - 1.) * 2.;
      float scan = textureGrad(uDetailsMap, vec3(uv, layer), du, dv).r;
      vec3 detail = textureGrad(uDetailsMap, vec3(uv, layer + 1.), du, dv).rgb;
      float strength = pattern == 1 ? .24 : pattern == 6 ? .44 : .64;
      if (vMaterial == ${interior} || kitchenAccent) strength = .13;
      base *= 1. + (scan - .52) * strength;
      rough = clamp(rough + (detail.b - .55) * .30, .12, .98);
      vec3 tangent = px * dv.y - py * du.y;
      vec3 bitangent = py * du.x - px * dv.x;
      float inverseSign = sign(du.x*dv.y - du.y*dv.x);
      normal = normalize(n + inverseSign * strength *
        (normalize(tangent + vec3(1e-8)) * (detail.r * 2. - 1.) + normalize(bitangent + vec3(1e-8)) * (1. - detail.g * 2.)));
    }
    if (pattern == 13) {
      float flecks = 1. - smoothstep(.001,.012,footprint);
      float grains = vnoise(vW*290.);
      float crystals = smoothstep(.65,.83,grains);
      float clumps = mix(fbm(vW*47.),.47,smoothstep(.007,.028,footprint));
      base *= mix(vec3(.64,.63,.60),vec3(1.29,1.20,1.11),clumps);
      base += flecks * (crystals*vec3(.16,.105,.075) - .36 * (1.-smoothstep(.23,.46,grains)) * base);
      rough = clamp(rough + flecks * (.10*grains - .05), .16,.55);
    }
    if (pattern == 10 && abs(n.y) > .9) {
      // Pale irregular stone chips in the grey approach paving, seen in the garden photos.
      vec2 p = vW.xz * 10., cell = floor(p), local = fract(p);
      float first = 5., second = 5., stone = 0.;
      for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) {
        vec2 offset = vec2(x,y), id = cell + offset;
        vec2 delta = offset + .12 + .76*vec2(h21(id),h21(id+39.7)) - local;
        float dist = dot(delta,delta);
        if (dist < first) { second = first; first = dist; stone = h21(id+5.2); }
        else second = min(second,dist);
      }
      vec2 pixel = 10. * (abs(px.xz) + abs(py.xz));
      float footprint = max(pixel.x, pixel.y);
      float mortar = 1.-smoothstep(.016,.07+footprint*.24,second-first);
      float mosaic = mix(.91 + .30*stone,.48,mortar);
      base *= mix(mosaic,.94,smoothstep(.12,.80,footprint));
    }
    if (pattern == 3 || pattern == 4 || pattern == 6 || pattern == 11 || pattern == 14) {
      vec2 units = pattern == 4 ? vec2(.23,.075)/b.z : pattern == 6 ? vec2(1.4,1.) : (pattern == 11 || pattern == 14) ? vec2(1.,.5) : vec2(1.);
      vec2 tile = uv / units, pixel = (abs(du) + abs(dv)) / units;
      if (pattern != 3 && pattern != 14) tile.x += mod(floor(tile.y),2.)*.5;
      float seam = joint(tile, pixel, pattern == 4 ? vec2(.015,.045) : vec2(pattern == 11 ? .004 : .0015) / (b.z * units));
      // Measure the footprint before the discontinuous running-bond offset.
      float detail = 1. - smoothstep(.08,.60,max(pixel.x,pixel.y));
      seam *= detail;
      base *= mix(1., .94 + .12*h21(floor(tile)), detail) * mix(1.,pattern == 4 ? 1.55 : .80,seam);
      if (pattern == 14 && b.z < .2) base *= mix(1.,.78+.4*h21(floor(tile)+17.),detail);
      rough = mix(rough,.90,seam);
      if (pattern == 6 && detail > .0) {
        vec2 edge = fract(tile + .5) - .5;
        vec2 slope = sign(edge) * (1. - smoothstep(vec2(.006),vec2(.044),abs(edge)));
        vec3 relief = abs(n.y) > .9 ? vec3(slope.x,0.,slope.y)
          : abs(n.x) > abs(n.z) ? vec3(0.,slope.y,slope.x) : vec3(slope,0.);
        normal = normalize(normal - relief * (.24 * detail));
      }
    }
    // Dry soil has broad warm and cool patches between finer aggregate.
    if (pattern == 7 && b.w == 4.) {
      float soil = fbm(vW*.72);
      base *= mix(vec3(.62,.59,.54), vec3(1.32,1.23,1.13), smoothstep(.25,.72,soil));
      float grain = vnoise(vW * 67.) - .5;
      base *= 1. + grain*.38 + (vnoise(vW*8.)-.5)*.26;
      if (vW.y < -.50) {
        float grass = smoothstep(.46,.63,soil + .16*(vnoise(vW*14.)-.5));
        base *= mix(vec3(1.), vec3(.48,.68,.41),grass*.86);
      }
    }
    if (pattern == 12) {
      // Uneven growth across the bed, with finer blades fading into the distant canopy.
      float growth = fbm(vec3(vW.xz * .85, 17.));
      float fine = vnoise(vec3(vW.x * 105., vW.z * 43., 8.)) - .5;
      float resolved = 1. - smoothstep(.008, .035, max(length(px), length(py)));
      base *= mix(vec3(.61,.72,.65), vec3(1.24,1.14,.88), smoothstep(.27,.66,growth))
        * (1. + .38 * fine * resolved);
    }
    if (leaf) {
      float cluster = vnoise(vW * 1.6);
      base *= mix(vec3(.61,.71,.62),vec3(1.25,1.17,.91),cluster) * (.87 + .26*vnoise(vW*9.));
    }
  }
  vec4 baked = leaf ? vec4(vLightmap.x, 0., 0., 0.) : texture(uLight, vec2(abs(vLightmap.x),vLightmap.y));
  if (vLightmap.x < -.5) {
    // Enclosed fixture cylinders have no rectangular face in the lightmap.
    baked = vec4(.093 + .06*max(n.y,0.), .025, .035, .04);
  } else if (vLightmap.x < 0.) {
    // Furniture uses a room-scale sky estimate because it has no baked faces.
    baked = vec4(.20 + .15*max(n.y,0.), .08, .10, .13);
  }
  float facing = max(dot(n, uSunDir), 0.);
  float nl = max(dot(normal, uSunDir), 0.);
  float nv = max(dot(normal, view), 1e-3);
  float visible = uSunOn > 0. && (facing > 0. || leaf) ? shadow(vW, n, facing) : 0.;
  vec3 halfway = normalize(view + uSunDir);
  vec3 f0 = mix(vec3(.04), base, metal);
  vec3 fresnel = F_Schlick(f0, max(dot(uSunDir, halfway), 0.));
  vec3 diffuse = base * (1. - metal) / PI;
  float micro = max(rough * rough, .035);
  // Broaden undersampled sun highlights where the shading normal varies across a pixel.
  vec3 nx = dFdx(normal), ny = dFdy(normal);
  micro = sqrt(min(1., micro*micro + min(.5 * (dot(nx,nx) + dot(ny,ny)), .18)));
  vec3 specular = fresnel * D_GGX(max(dot(normal,halfway),0.), micro) * V_Smith(nv,nl,micro);
  vec3 direct = (diffuse*(1.-fresnel)+specular)*uSunE*nl*visible;
  if (leaf) {
    float through = pow(max(dot(-view,uSunDir),0.),3.);
    direct = diffuse * uSunE * visible * (.22 + .60*abs(dot(n,uSunDir)) + through*vec3(.54,.68,.24));
  }

  float transfer = mix(baked[uLightSlot + 1], baked[uLightSlot + 2], uLightBlend);
  // Approximate the remaining diffuse bounces using the current sky and ground colours.
  vec3 roomBounce = mix(uGnd,uHor,.62) * vec3(1.13,1.0,.82);
  vec3 skyLight = max(shIrradiance(normalize(mix(n,normal,.4))), 0.);
  // Light reflected by the pale room finishes loses much of the blue sky tint.
  vec3 indirectTint = vec3(1.10,1.0,.85) * dot(skyLight,vec3(.2126,.7152,.0722));
  skyLight = mix(indirectTint, skyLight, smoothstep(.08,.48,baked.r));
  float skyVisibility = baked.r * mix(.68,1.04,smoothstep(.04,.58,baked.r));
  vec3 ambient = diffuse * ((skyLight + mix(roomBounce,vec3(.055),baked.r)) * skyVisibility
    + transfer*transfer*uSunE);
  vec3 reflected = reflect(-view, normal);
  vec3 env = sky(normalize(mix(reflected, normal, micro * .86)));
  vec3 sheen = env * envBRDF(f0, rough, nv) * skyVisibility;
  bool reflectiveFloor = vMaterial == ${floor} || vMaterial == ${woodFloor};
  if (uReflectionPixel.x > 0. && reflectiveFloor && n.y > .99 && abs(vW.y - uReflectionHeight) < .006) {
    vec2 screen = gl_FragCoord.xy / uSceneSize;
    bool wood = vMaterial == ${woodFloor};
    float lod = wood ? .8 + 5. * rough : 0.;
    vec2 blur = uReflectionPixel * (.65 + 5. * rough);
    vec3 mirror = textureLod(uReflection, screen, lod).rgb * .4;
    mirror += .15 * (textureLod(uReflection, screen + vec2(blur.x,0.), lod).rgb
      + textureLod(uReflection, screen - vec2(blur.x,0.), lod).rgb
      + textureLod(uReflection, screen + vec2(0.,blur.y), lod).rgb
      + textureLod(uReflection, screen - vec2(0.,blur.y), lod).rgb);
    float reflection = (1. - smoothstep(.24,.75,rough)) * (wood ? .49 : .76);
    sheen = mix(sheen, mirror * F_Schlick(f0, nv), reflection);
  }
  vec3 light = direct + ambient + sheen;
  float distance = length(vW - uCam);
  light = mix(light, sky(normalize(vec3(-view.x,.02,-view.z))), 1.-exp(-max(distance-6.,0.)*.0012));
  // Neutral comparisons use the selected swatch and a soft visibility cue.
  float studioKey = .90 + .10 * dot(n,normalize(vec3(-.5,.8,-.3)));
  o = vec4(outputLight(mix(light, base * studioKey * (.60 + .40*sqrt(baked.r)), uStudio)), 1.);
}`;

  const glassFS = (count, screenMaterial) => header + skyCommon + sceneOutput + `
uniform vec4 uMatA[${count}];
uniform vec3 uCam;
uniform float uFrontMirror, uReflectionZ, uUseTransmission, uRoomGlass;
uniform vec2 uSceneSize;
uniform sampler2D uReflection, uTransmission;
in vec3 vW, vNormal;
flat in int vMaterial;
out vec4 o;
void main() {
  vec3 n = normalize(vNormal), view = normalize(uCam-vW);
  if (vMaterial == ${screenMaterial}) {
    vec2 wire = (abs(n.z) > abs(n.x) ? vW.xy : vW.zy) / .0024;
    vec2 footprint = max(fwidth(wire),vec2(.0001));
    vec2 distance = abs(fract(wire+.5)-.5);
    vec2 coverage = clamp((min(distance+.5*footprint,.064) -
                           max(distance-.5*footprint,-.064))/footprint,0.,1.);
    coverage = mix(coverage,vec2(.128),smoothstep(vec2(.35),vec2(1.2),footprint));
    float opacity = 1. - (1.-coverage.x)*(1.-coverage.y);
    vec3 lit = uMatA[vMaterial].rgb * mix(sky(normalize(n+vec3(0.,.8,0.))),vec3(1.),uStudio);
    o = vec4(outputLight(lit)*opacity,opacity);
    return;
  }
  float cosine = clamp(dot(n,view),0.,1.);
  float fresnel = .04 + .96 * pow(1.-cosine,5.);
  // Incoherent reflections from both surfaces of a thin pane.
  fresnel = 2.*fresnel/(1.+fresnel);
  vec3 tint = uMatA[vMaterial].rgb;
  float haze = smoothstep(.15,.95,uMatA[vMaterial].a);
  vec2 screen = gl_FragCoord.xy/uSceneSize;
  vec3 ray = reflect(-view,n);
  vec3 daylight = sky(normalize(n + vec3(0.,.65,0.)));
  vec3 environment = mix(sky(ray), uGnd * mix(.19,.42,smoothstep(-.5,.7,ray.y)), uRoomGlass);
  if (uFrontMirror > .5 && n.z < -.99 && abs(vW.z - uReflectionZ) < .05) {
    vec2 pixel = vec2(1.) / vec2(textureSize(uReflection,0));
    environment = texture(uReflection,screen).rgb * .72
      + .14 * (texture(uReflection,screen + pixel*.65).rgb + texture(uReflection,screen - pixel*.65).rgb);
  }
  environment = mix(environment,daylight,.78*haze);
  vec3 diffuseLight = daylight * tint;
  if (uUseTransmission > .5 && haze > .0) {
    // A nearby pane diffuses a larger patch of the image than a distant one.
    float radius = uSceneSize.y * .085 * haze / max(1.,length(uCam-vW));
    vec3 behind = textureLod(uTransmission,screen,log2(max(1.,radius))).rgb;
    diffuseLight = mix(behind * mix(vec3(1.),tint,.15), diffuseLight, .22);
  }
  float scatter = mix(.035,.994,haze);
  float alpha = fresnel + (1.-fresnel)*scatter;
  vec3 reflected = environment * mix(vec3(1.),tint,.10);
  vec3 radiance = fresnel*reflected + (1.-fresnel)*scatter*mix(tint*.29,diffuseLight,haze);
  vec3 color = mix(radiance / alpha, tint*.70, uStudio);
  alpha = mix(alpha,.17+.35*haze,uStudio);
  o = vec4(outputLight(color) * alpha, alpha);
}`;
  const downFS = header + `
uniform sampler2D uTex; uniform vec2 uPx; uniform float uFirst, uThr, uKnee; in vec2 vUV; out vec4 o;
vec3 T(vec2 k){ return texture(uTex,vUV+uPx*k).rgb; }
float luma(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec3 prefilter(vec3 c){ float br=max(max(c.r,c.g),c.b); float s=clamp(br-uThr+uKnee,0.,2.*uKnee); s=s*s/(4.*uKnee+1e-4); return c*max(s,br-uThr)/max(br,1e-4); }
void main(){
  vec3 A=T(vec2(-2,2)),B=T(vec2(0,2)),C=T(vec2(2,2)),D=T(vec2(-2,0)),E=T(vec2(0,0)),F=T(vec2(2,0)),G=T(vec2(-2,-2)),Hh=T(vec2(0,-2)),I=T(vec2(2,-2)),J=T(vec2(-1,1)),K=T(vec2(1,1)),L=T(vec2(-1,-1)),M=T(vec2(1,-1));
  if(uFirst>.5){
    vec3 g0=prefilter((A+B+D+E)*.25),g1=prefilter((B+C+E+F)*.25),g2=prefilter((D+E+G+Hh)*.25),g3=prefilter((E+F+Hh+I)*.25),g4=prefilter((J+K+L+M)*.25);
    float w0=1./(1.+luma(g0)),w1=1./(1.+luma(g1)),w2=1./(1.+luma(g2)),w3=1./(1.+luma(g3)),w4=1./(1.+luma(g4));
    o=vec4((g0*w0+g1*w1+g2*w2+g3*w3)*.125+g4*w4*.5,1.);
    o.rgb/=((w0+w1+w2+w3)*.125+w4*.5);
  } else {
    o=vec4(E*.125+(A+C+G+I)*.03125+(B+D+F+Hh)*.0625+(J+K+L+M)*.125,1.);
  }
}`;

  const upFS = header + `
uniform sampler2D uTex; uniform vec2 uPx; uniform float uRadius; in vec2 vUV; out vec4 o;
void main(){
  vec2 r=uPx*uRadius; vec3 c=texture(uTex,vUV).rgb*4.;
  c+=(texture(uTex,vUV+vec2(-r.x,0)).rgb+texture(uTex,vUV+vec2(r.x,0)).rgb+texture(uTex,vUV+vec2(0,-r.y)).rgb+texture(uTex,vUV+vec2(0,r.y)).rgb)*2.;
  c+=texture(uTex,vUV+r*vec2(-1,-1)).rgb+texture(uTex,vUV+r*vec2(1,-1)).rgb+texture(uTex,vUV+r*vec2(-1,1)).rgb+texture(uTex,vUV+r*vec2(1,1)).rgb;
  o=vec4(c/16.,1.);
}`;


  const postFS = header + toneMapping + `
uniform sampler2D uScene, uBloom;
uniform float uExposure, uBloomK, uStudio;
uniform vec2 uPixel;
in vec2 vUV;
out vec4 o;

float luminance(vec3 color) {
  float light = max(0.,dot(color,vec3(.299,.587,.114)) * uExposure);
  if (light > .76) light = mix(1. - .0576 / (light - .52), min(light,1.), uStudio);
  return sqrt(light);
}
vec3 sampleScene(vec2 uv) {
  vec3 middle = texture(uScene,uv).rgb;
  float nw = luminance(texture(uScene,uv+uPixel*vec2(-1., 1.)).rgb);
  float ne = luminance(texture(uScene,uv+uPixel*vec2( 1., 1.)).rgb);
  float sw = luminance(texture(uScene,uv+uPixel*vec2(-1.,-1.)).rgb);
  float se = luminance(texture(uScene,uv+uPixel*vec2( 1.,-1.)).rgb);
  float center = luminance(middle);
  float low = min(center,min(min(nw,ne),min(sw,se)));
  float high = max(center,max(max(nw,ne),max(sw,se)));
  if (high-low < max(.041,high*.105)) return middle;
  vec2 dir = vec2(sw+se-nw-ne, ne+se-nw-sw);
  if (dot(dir,dir) < .001) {
    // A rail or mullion can occupy a pixel without reaching the diagonal taps.
    vec3 acrossX = (texture(uScene,uv+vec2(uPixel.x,0.)).rgb + texture(uScene,uv-vec2(uPixel.x,0.)).rgb)*.5;
    vec3 acrossY = (texture(uScene,uv+vec2(0.,uPixel.y)).rgb + texture(uScene,uv-vec2(0.,uPixel.y)).rgb)*.5;
    vec3 across = abs(luminance(acrossX)-center) > abs(luminance(acrossY)-center) ? acrossX : acrossY;
    return mix(middle,across,.22);
  }
  float reduce = max(.008,(nw+ne+sw+se)*.03125);
  dir = clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-6.),vec2(6.)) * uPixel;
  vec3 filtered = (texture(uScene,uv-dir/3.).rgb + texture(uScene,uv+dir/3.).rgb)*.5;
  float edge = luminance(filtered);
  return edge >= low && edge <= high ? filtered : middle;
}
void main() {
  vec3 light = (sampleScene(vUV) + texture(uBloom,vUV).rgb*uBloomK) * uExposure;
  vec3 color = mix(toneMap(light), clamp(light,0.,1.), uStudio);
  o = vec4(mix(color*12.92, 1.055*pow(max(color,0.),vec3(1./2.4))-.055, step(.0031308,color)),1.);
}`;
  return { meshVS, meshFS, depthVS, depthFS, fullVS, skyFS, glassFS, downFS, upFS, postFS };
})();
