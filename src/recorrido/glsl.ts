// Fragmentos comunes a relieve, cauces y edificios. La matriz de cámara se
// usa también en las etiquetas HTML, sin aproximar su movimiento en pantalla.
const projection = `
uniform vec3 center, rightAxis, upAxis, front;
uniform vec2 factor, offset, extent;
uniform float distanceKm;
vec4 clipAt(vec3 pos) {
  vec3 v = pos - center;
  float w = distanceKm + dot(front, v);
  return vec4(factor * vec2(dot(v, rightAxis), dot(v, upAxis)) + offset * w, w * 1.00012 - .008, w);
}
`

export const landVertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 coord;
${projection}
uniform highp sampler2D heights;
out vec2 ground;
out vec3 normal;
out float depth, altitude, fillLight;
// Leer los dos bytes de cada nodo ANTES de interpolar. Con LINEAR sobre
// RG8, un redondeo al pasar de 255 a 256 m deforma las curvas de nivel.
float heightNode(ivec2 uv) {
  return dot(texelFetch(heights, uv, 0).rg, vec2(65.280,.255)) - .512;
}
float heightAt(vec2 xy) {
  ivec2 last = textureSize(heights, 0) - 1;
  vec2 uv = clamp(xy / extent, 0., 1.);
  vec2 p = vec2(uv.x, 1.-uv.y) * vec2(last);
  ivec2 corner = min(ivec2(p),last-1);
  vec2 f = p-vec2(corner);
  float upper = mix(heightNode(corner), heightNode(corner+ivec2(1,0)), f.x);
  float lower = mix(heightNode(corner+ivec2(0,1)),heightNode(corner+ivec2(1,1)),f.x);
  return mix(upper,lower,f.y);
}
void main() {
  // Malla adaptativa. Cerca del centro se muestrea la superficie con más densidad.
  vec2 shift = coord * (.53 + 3.9 * coord * coord) * distanceKm;
  ground = clamp(center.xy + shift, vec2(0.), extent);
  vec2 stepKm = extent / (vec2(textureSize(heights, 0)) - 1.);
  altitude = heightAt(ground);
  float dx = heightAt(ground + vec2(stepKm.x, 0.)) - heightAt(ground - vec2(stepKm.x, 0.));
  float dy = heightAt(ground + vec2(0., stepKm.y)) - heightAt(ground - vec2(0., stepKm.y));
  normal = normalize(vec3(-dx / stepKm.x, -dy / stepKm.y, 2.));
  // Relleno lateral sobre las laderas. Se evalúa por vértice y se
  // conserva el sol de Blender como luz principal de la maqueta.
  fillLight = dot(max(vec4(0.),vec4(
    dot(normal,vec3(-.50,-.50,.707)),
    dot(normal,vec3(-.707,0.,.707)),
    dot(normal,vec3(-.50,.50,.707)),
    dot(normal,vec3(0.,.707,.707)))),vec4(.25));
  gl_Position = clipAt(vec3(ground, altitude));
  depth = gl_Position.w;
}
`

export const landFragment = `#version 300 es
precision highp float;
in vec2 ground;
in vec3 normal;
in float depth, altitude, fillLight;
uniform vec2 extent;
uniform vec3 mist;
uniform vec4 detailBox, shadowBox;
uniform sampler2D contactShadow, skyView;
uniform bool showShadows, hasSky;
uniform float distanceKm;
uniform bool satellite, detailed;
uniform sampler2D albedo, detail, grain;
out vec4 fragment;
void main() {
  vec2 uv = ground / extent;
  vec3 n = normalize(normal);
  float sun = dot(n, normalize(vec3(-.59, .43, .65)));
  float rim = max(0., dot(n, normalize(vec3(.76, .66, .25))));
  vec3 stone;
  if (satellite || detailed) {
    stone = satellite ? texture(albedo, vec2(uv.x,1.-uv.y)).rgb : vec3(.46,.49,.5);
    vec2 patchUV = (ground - detailBox.xy) / (detailBox.zw - detailBox.xy);
    vec2 margin = min(patchUV, 1.-patchUV);
    if (detailed && min(margin.x, margin.y) > 0.) {
      vec3 sharp = texture(detail, vec2(patchUV.x,1.-patchUV.y)).rgb;
      stone = mix(stone, sharp, smoothstep(.0, .06, min(margin.x, margin.y)));
    }
    float grey = dot(stone, vec3(.24,.64,.12));
    stone = mix(vec3(grey), stone, 1.16);
    stone = (stone - .42) * 1.12 + .42;
  } else {
    float steep = 1. - n.z;
    stone = mix(vec3(.24,.44,.40), vec3(.61,.61,.48), smoothstep(.0, 1.7, altitude));
    stone = mix(stone, vec3(.68,.58,.48), smoothstep(1.7, 3.4, altitude));
    stone = mix(stone, vec3(.51,.48,.44), smoothstep(.02,.47, steep));
    stone = mix(stone, vec3(.86,.89,.92), smoothstep(3.9,5.1, altitude - steep));
  }
  // A esta escala las bandas de 10 m ya no resuelven el detalle de las
  // obras. La pendiente y la cota pasan a ser el soporte de la cartografía.
  float closeUp = 1.-smoothstep(.82,1.95,distanceKm);
  float steepness = smoothstep(.0,.25,1.-n.z);
  vec3 slope = mix(vec3(.685,.632,.53), vec3(.355,.42,.47),steepness);
  stone = mix(stone, slope, .60*closeUp);
  // El acabado mineral es ilustrativo. Se ancla al terreno en coordenadas
  // locales sin cambiar sus cotas ni la posición de las obras y los cauces.
  vec2 axis = mat2(.8,.6,-.6,.8) * ground;
  vec2 lines = vec2(axis.x, axis.y*.68 + altitude*2.7);
  float wide = texture(grain, lines*.24).r-.5;
  float middle = texture(grain, axis*1.06).r-.5;
  float fine = texture(grain, lines*3.15).r-.5;
  float sand = texture(grain, ground*6.12).r-.5;
  float rock = dot(vec4(wide,middle,fine,sand), vec4(.17,.22,.29,.31));
  float mineral = mix(.29,.74,closeUp) * (.49 + .65*steepness);
  stone *= 1.+mineral*rock;
  stone += vec3(.052,.016,-.035) * wide * closeUp;
  // En el fondo de una quebrada se ve menos cielo que en la cumbre.
  // La máscara R8 calcula esa fracción a partir del relieve del sector.
  float sky = 1.;
  if (hasSky) {
    vec2 nodes = vec2(textureSize(skyView,0));
    vec2 texel = (vec2(uv.x,1.-uv.y)*(nodes-1.)+.5)/nodes;
    sky = smoothstep(.56,.965,texture(skyView,texel).r);
  }
  vec3 ambient = mix(vec3(.265,.36,.475),vec3(.45,.54,.685),sky);
  float direct = mix(max(sun,0.),fillLight,.17);
  vec3 light = ambient + vec3(.82,.687,.52)*direct + vec3(.094,.10,.11)*rim;
  vec3 color = stone * light;
  if (showShadows) {
    vec2 shadeUV = (ground - shadowBox.xy)/(shadowBox.zw-shadowBox.xy);
    float shadow = texture(contactShadow,vec2(shadeUV.x,1.-shadeUV.y)).r;
    color *= 1. - shadow * vec3(.48,.40,.31);
  }
  // Curvas de nivel cada 10 metros en las vistas cercanas de las obras.
  float level = altitude * 100.;
  float feather = max(fwidth(level),.003);
  float gap = abs(fract(level+.5)-.5);
  float isoline = (1.-smoothstep(.12,.91,gap/feather)) * (1.-smoothstep(.13,.58,feather));
  color *= 1.-.083 * isoline * (1.-smoothstep(1.4,2.25,distanceKm));
  color = mix(color, mist, .17 * smoothstep(1.08, 1.95, depth / distanceKm));
  float haze = smoothstep(1.5, 3.18, depth / distanceKm);
  float border = min(min(uv.x, uv.y),min(1.-uv.x,1.-uv.y));
  fragment = vec4(mix(color, mist, 1. - (1. - haze) * smoothstep(.0,.06,border)),1.);
}
`

export const meshVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 color;
${projection}
out vec3 paint, positionLocal;
out vec2 fixedCoord;
void main() {
  gl_Position = clipAt(position);
  paint = color;
  fixedCoord = position.xy;
  positionLocal = position - center;
}
`

export const meshFragment = `#version 300 es
precision highp float;
in vec3 paint, positionLocal;
in vec2 fixedCoord;
uniform sampler2D grain;
uniform vec3 front;
out vec4 fragment;
void main() {
  vec3 n = normalize(cross(dFdx(positionLocal),dFdy(positionLocal)));
  float sun = max(0., dot(n,normalize(vec3(-.59,.43,.65))));
  vec3 halfLight = normalize(normalize(vec3(-.59,.43,.65)) - front);
  float spec = pow(max(dot(n,halfLight),0.),14.);
  float rough = texture(grain, fixedCoord * 6.).r-.5;
  vec3 matte = paint * (vec3(.49,.56,.68) + sun * vec3(.83,.72,.63));
  fragment = vec4(matte * (1.+.12*rough) + .11*spec,1.);
}
`

// El ancho, los brillos y la velocidad son símbolos gráficos, sin escala
// de caudal. Los tramos con sentido incierto conservan ondulación local.
export const riverVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 tangent;
layout(location=2) in float side;
layout(location=3) in float course;
layout(location=4) in float direction;
layout(location=5) in float cap;
${projection}
uniform vec2 viewport;
uniform float stroke;
out float bank, endCap, relativeDepth, chainage, moving;
void main() {
  vec4 pos = clipAt(position);
  vec4 next = clipAt(position+tangent);
  vec2 line = (next.xy/next.w - pos.xy/pos.w) * viewport;
  vec2 perp = vec2(-line.y,line.x)/max(length(line),.00001);
  relativeDepth = pos.w/distanceKm;
  float widthScale = 1. - .5 * smoothstep(1.05,2.2,relativeDepth);
  pos.xy += (perp * side + vec2(perp.y,-perp.x)*cap) * stroke * widthScale * pos.w / viewport;
  // Las pasadas bajo caminos son más cortas que una celda del relieve.
  // Compensar la precisión de la cota al acercarse sin atravesar los cerros.
  pos.z -= max(.000046 * pos.w / distanceKm, .008 * min(.1, .014 / max(pos.w,.004)));
  gl_Position = pos;
  bank = side;
  endCap = cap;
  chainage = course;
  moving = direction;
}
`

export const riverFragment = `#version 300 es
precision highp float;
in float bank,endCap,relativeDepth,chainage,moving;
uniform float seconds, alertMix, distanceKm, signalType;
uniform bool rim;
uniform highp sampler2D depthBuffer;
uniform vec2 signalAt, viewport;
out vec4 fragment;
// Ruido suave de valor en las coordenadas del cauce. Las partículas quedan
// ligadas al trazado aunque se rote la cámara. No hay textura externa.
float hash(vec2 q) {
  vec3 k = fract(vec3(q.xyx) * vec3(.1031,.11369,.13787));
  k += dot(k,k.yzx+31.17);
  return fract((k.x+k.y)*k.z);
}
float waterNoise(vec2 p) {
  vec2 a = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
             mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}

// Los frentes tienen una punta iluminada, una cola difusa y un segundo
// filamento, más lento, que se separa de la corriente central.
vec2 ripples(float u, float b, float t) {
  float x = u-.78*t;
  float aa = clamp(.48*fwidth(u),.015,.10);
  float path = waterNoise(vec2(x*.93, b+.11*t))-.5;
  float v = b + .52*path + .105*sin(6.3*(.47*x+.13*b));
  float bow = .17*v*v;
  float q = x + bow + .27*path;
  float spray = waterNoise(vec2(q*5.8+v, v*2.73-.24*t));
  float facet = waterNoise(vec2((u-.48*t)*3.31 - .52*v, 2.6*b + .12*t));
  float r = .23 * sin(6.28*(q*2.12+ .25*facet)) + .44 * (spray-.5) + .85 * (facet-.5);
  float head = fract(q + .10*facet + .61) - .61;
  float trail = smoothstep(-.42,-.047,head) * (1.-smoothstep(-aa,.06+aa,head));
  float jet = exp(-11.*v*v);
  float tip = trail * (.19 + .99*jet) * (.61 + .56*spray);
  float branch = exp(-39.*(v-.42)*(v-.42)) * smoothstep(.29,.89,facet);
  float foam = tip + .66*branch + .44 * smoothstep(.52,.96,spray) * smoothstep(.16,.76,abs(b));
  return vec2(r,foam);
}

void main() {
  float s = length(vec2(bank,endCap));
  float aa = clamp(.6*fwidth(s),.025,.22);
  float endFade = 1.-smoothstep(1.55,2.23,relativeDepth);
  if (gl_FragCoord.z > texelFetch(depthBuffer,ivec2(gl_FragCoord.xy),0).r) discard;
  bool guide = signalType > 2.5;
  vec2 screen = gl_FragCoord.xy / vec2(textureSize(depthBuffer,0)) * viewport;
  float mark = guide ? 0. : signalType > 1.5 ? alertMix :
    signalType > .5 ? alertMix*(1.-smoothstep(32.,62.,distance(screen,signalAt))) : 0.;
  if (rim) {
    vec3 edge = mix(vec3(.013,.105,.15), vec3(.245,.009,.054), mark);
    fragment = vec4(edge,(guide ? .58 : 1.)*(1.-smoothstep(.91-aa,1.,s))*endFade);
    return;
  }
  float alpha = (1.-smoothstep(.78-aa,.82+aa,s))*endFade;
  if (guide) {
    // Guía discontinua sobre una base fina, sin sugerir el movimiento
    // de una corriente al aire libre entre las bocas de un túnel.
    float dash = smoothstep(.36,.46,abs(fract(chainage/.14)-.5));
    float ink = 1.-smoothstep(.28,.34,abs(fract(chainage/.14)-.5));
    fragment = vec4(mix(vec3(.07,.48,.63),vec3(.63,.92,1.),ink),alpha*(1.-.68*dash));
    return;
  }
  float level = clamp(log2(max(distanceKm,.21)/.71),-2.,3.);
  float base = 15.*exp2(-floor(level));
  vec2 wave = mix(ripples(chainage*base,bank,seconds),ripples(chainage*base*.5,bank,seconds),smoothstep(.02,.98,fract(level)));
  // En estuarios y embalses se ven reflejos suaves sin una traslación
  // que atribuya al agua un sentido de movimiento no comprobado.
  float swell = waterNoise(vec2(chainage*base*2.+bank*.35,bank*1.1+sin(seconds*.83)*.65));
  float glints = waterNoise(vec2(chainage*base*6.-bank,bank*2.4+cos(seconds*1.6)));
  vec2 still = vec2(.45*(swell-.5)+.15*(glints-.5),.8*smoothstep(.47,.94,glints));
  wave = mix(still,wave,moving);
  vec3 deep = mix(vec3(.012,.27,.47), vec3(.48,.022,.064), mark);
  vec3 body = mix(vec3(.008,.585,.78), vec3(.939,.084,.15), mark);
  vec3 light = mix(vec3(.28,.91,.97), vec3(1.,.448,.478), mark);
  float farBank = smoothstep(.52, .8, -bank);
  float nearBank = smoothstep(.28, .87, bank);
  float shimmer = wave.x;
  vec3 color = mix(body, deep, clamp(.08 + .74*nearBank + .33*farBank - .72*shimmer, 0., 1.));
  color = mix(color, light, clamp(.27 - bank*.22 + .9*shimmer,0.,1.));
  color = mix(color, vec3(.98,1.,1.), .94 * smoothstep(.08,1.,wave.y));
  fragment = vec4(color,alpha);
}
`
