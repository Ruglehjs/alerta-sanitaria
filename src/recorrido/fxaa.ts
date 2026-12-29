// Adaptación de https://github.com/mattdesl/glsl-fxaa v3.0.0 para WebGL 2.
// Usamos el par de muestras cercanas para preservar el detalle del terreno.
// Avisos completos en el programa y en /territorio/glsl-fxaa-LICENSE.txt.
export const triangle = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}
`

export const smoothEdges = `#version 300 es
/*
The MIT License (MIT)
Copyright (c) 2014 Matt DesLauriers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE
OR OTHER DEALINGS IN THE SOFTWARE.



Basic FXAA implementation based on the code on geeks3d.com with the
modification that the texture2DLod stuff was removed since it's
unsupported by WebGL.

--

From:
https://github.com/mitsuhiko/webgl-meincraft

Copyright (c) 2011 by Armin Ronacher.

Some rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.

    * Redistributions in binary form must reproduce the above
      copyright notice, this list of conditions and the following
      disclaimer in the documentation and/or other materials provided
      with the distribution.

    * The names of the contributors may not be used to endorse or
      promote products derived from this software without specific
      prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
*/

precision highp float;
uniform sampler2D scene;
out vec4 fragment;

float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }

void main() {
  vec2 stepUV = 1. / vec2(textureSize(scene, 0));
  vec2 uv = gl_FragCoord.xy * stepUV;
  vec3 center = texture(scene, uv).rgb;
  float nw = luma(texture(scene, uv - stepUV).rgb);
  float ne = luma(texture(scene, uv + vec2(stepUV.x, -stepUV.y)).rgb);
  float sw = luma(texture(scene, uv + vec2(-stepUV.x, stepUV.y)).rgb);
  float se = luma(texture(scene, uv + stepUV).rgb);
  float lo = min(luma(center), min(min(nw, ne), min(sw, se)));
  float hi = max(luma(center), max(max(nw, ne), max(sw, se)));
  // Conservar textura, grano y curvas de nivel fuera de las aristas.
  float contrast = hi - lo;
  if (contrast < max(.055, .12 * hi)) {
    fragment = vec4(center, 1.);
    return;
  }
  vec2 dir = vec2(sw + se - nw - ne, nw + sw - ne - se);
  float bias = max((nw + ne + sw + se) * .03125, 1. / 128.);
  // Limitar el radio a 0,75 px para conservar barandas y bordes delgados.
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + bias), -4.5, 4.5) * stepUV;
  vec3 edge = .5 * (texture(scene, uv - dir / 6.).rgb + texture(scene, uv + dir / 6.).rgb);
  fragment = vec4(mix(center, edge, .76 * smoothstep(.055, .11, contrast)), 1.);
}
`
