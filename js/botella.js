// Motor de las botellas.
// El vidrio está renderizado con trazado de rayos en Blender, un pase por cada luz del estudio.
// Como la botella es simétrica, al girar solo cambia la etiqueta: el shader la proyecta sobre el
// cilindro con la misma cámara del render y mezcla las luces en vivo. Sirve para girar 360° sin perder calidad.
const Botellas = (() => {
  const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D izq, der, atr, dif, bri, alfa, etA, etB;
uniform float giro, vel, mezcla; uniform vec3 luz, tinte;
const float D=9., CH=2.3, FH=2.36, FW=.84, ZC=1.13, R=.3618, Z0=.33, Z1=1.06, PI=3.14159265;
vec3 lin(vec3 c){ return pow(c, vec3(2.4))*4.; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec4 etiqueta(vec2 uv, float f){
  vec4 a = textureLod(etA, uv, f), b = textureLod(etB, uv, f); vec4 c = mix(a,b,mezcla); return vec4(pow(c.rgb,vec3(2.2)), c.a); }
void main(){
  vec2 t = vec2(v.x, 1.-v.y);
  vec3 tl = vec3(1.,.95,.88), tr = mix(vec3(1.), tinte, .28), ta = mix(vec3(1.,.93,.8), tinte, .22);
  vec3 c = lin(texture(izq,t).rgb)*luz.x*tl + lin(texture(der,t).rgb)*luz.y*tr + lin(texture(atr,t).rgb)*luz.z*ta;
  float lab=0.;
  float sx=(v.x-.5)*FW/D, sz=((v.y-.5)*FH+ZC-CH)/D;
  float a=sx*sx+1., disc=D*D-a*(D*D-R*R);
  if(disc>0.){
    float s=(D-sqrt(disc))/a, x=s*sx, y=s-D, z=CH+s*sz, w=(z-Z0)/(Z1-Z0), e=fwidth(w);
    float m=smoothstep(-e*.5,e*.5,w)*smoothstep(-e*.5,e*.5,1.-w);
    if(m>0.){
      float u=.5+atan(x,-y)/(2.*PI)+giro;
      vec2 px=vec2(length(vec2(dFdx(x),dFdx(y)))/(2.*PI*R)*float(textureSize(etA,0).x), abs(dFdy(w))*float(textureSize(etA,0).y));
      float f=max(0.,log2(max(px.x*.7,px.y))-.35);
      vec4 L=vec4(0.); for(int i=0;i<7;i++){ float k=(float(i)-3.)/6.; L+=etiqueta(vec2(u+k*vel,1.-w),f); } L/=7.;
      vec2 r=vec2(t.x,(t.y-.5)/.4);
      vec3 d=lin(texture(dif,r).rgb)*luz, g=lin(texture(bri,r).rgb)*luz*.72;
      vec3 papel=L.rgb*(d.r*tl+d.g*tr+d.b*ta)*1.1+g.r*tl+g.g*tr+g.b*ta;
      lab=m*L.a; c=mix(c,papel,lab);
    }
  }
  // el ámbar tira a dorado; los brillos blancos no cambian
  float am=max(c.r-c.b,0.)*(1.-lab); c.g+=am*.115; c.r-=am*.07;
  float al=texture(alfa,t).r;
  c=pow(aces(c*1.12),vec3(1./2.2));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  o=vec4(c*al,al);
}`;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2, lista = new Set(), etiquetas = new Map();
  let gl, lienzo, U, listo = false, pedido = 0, antes = 0;
  const puntero = { x: 0, y: 0 };

  function textura(img, mapas) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mapas ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  // pases: { izq, der, atr, dif, bri, alfa } ya decodificados
  function iniciar(pases) {
    lienzo = document.createElement('canvas');
    gl = lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('sin WebGL 2');
    const pr = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(pr, n);
    const u = {}; for (const n of ['giro', 'vel', 'mezcla', 'luz', 'tinte']) u[n] = U(n);
    ['izq', 'der', 'atr', 'dif', 'bri', 'alfa', 'etA', 'etB'].forEach((n, i) => {
      gl.uniform1i(U(n), i); if (pases[n]) { gl.activeTexture(gl.TEXTURE0 + i); textura(pases[n]); }
    });
    U = u; listo = true;
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); listo = false; api.alPerder?.(); });
    pedir();
  }
  function ponerEtiqueta(id, img, grande) {
    const v = etiquetas.get(id) || {}, k = grande ? 'grande' : 'chica'; if (v[k] || !listo) return;
    gl.activeTexture(gl.TEXTURE6); v[k] = textura(img, true); etiquetas.set(id, v);
    lista.forEach(b => { if (b.id === id || b.previa === id) b.sucia = true; }); pedir();
  }
  // las versiones grandes ocupan mucha memoria de video: queda solo la que se está mirando
  function soltar(menos) { etiquetas.forEach((v, id) => { if (v.grande && v.chica && !menos.includes(id)) { gl.deleteTexture(v.grande); v.grande = null; } }); }
  const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  class Botella {
    constructor(canvas, id, op = {}) {
      this.c = canvas; this.x = canvas.getContext('2d'); this.id = this.previa = id; this.tinte = rgb(op.tinte || '#ffffff');
      this.ang = op.ang || 0; this.meta = 0; this.v = 0; this.mezcla = 1; this.nitidez = 1; this.sucia = true; this.visible = false; this.sigueLuz = !!op.sigueLuz; this.luz = [1, 1, 1];
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.sucia = true; pedir(); }, { rootMargin: '120px' }).observe(canvas);
      new ResizeObserver(() => { this.sucia = true; pedir(); }).observe(canvas);
      lista.add(this);
    }
    cambiar(id, tinte, vuelta = 1) {
      if (id === this.id) return;
      this.previa = this.id; this.id = id; if (tinte) this.tinte = rgb(tinte);
      if (quieto.matches) { this.mezcla = 1; this.meta = this.ang = 0; } else { this.mezcla = 0; this.meta = Math.round(this.meta / TAU) * TAU + TAU * vuelta; }
      this.sucia = true; pedir();
    }
    girarA(r) { this.meta = r; if (quieto.matches) this.ang = r; this.sucia = true; pedir(); }
    dorso() { return Math.abs(Math.round(this.meta / Math.PI)) % 2 === 1; }
    paso(dt) {
      if (this.arrastrando) { this.v *= .8; this.sucia = true; }
      else {
        // resorte amortiguado hacia la cara elegida
        const d = this.meta - this.ang; if (Math.abs(d) > 1e-4 || Math.abs(this.v) > 1e-3) { this.v += (d * 30 - this.v * 9.5) * dt; this.ang += this.v * dt; this.sucia = true; } else { this.ang = this.meta; this.v = 0; }
      }
      if (this.mezcla < 1) { this.mezcla = Math.min(1, this.mezcla + dt * 2.6); this.sucia = true; }
      if (this.sigueLuz) {
        const w = Math.sin(this.ang) * .12, m = [1 - puntero.x * .5 + w, 1 + puntero.x * .6 - w, 1.05 - puntero.y * .35];
        this.luz = this.luz.map((l, i) => { const n = l + (m[i] - l) * Math.min(1, dt * 7); if (Math.abs(n - l) > .0015) this.sucia = true; return n; });
      }
    }
    dibujar() {
      const e = etiquetas.get(this.id), a = etiquetas.get(this.previa) || e; if (!e) return false;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(this.c.offsetWidth * dpr * this.nitidez), h = Math.round(w * 2.36 / .84); if (!w) return false;
      if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
      if (lienzo.width < w || lienzo.height < h) { lienzo.width = Math.max(lienzo.width, w); lienzo.height = Math.max(lienzo.height, h); }
      gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, a.grande || a.chica); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, e.grande || e.chica);
      gl.uniform1f(U.giro, this.ang / TAU); gl.uniform1f(U.vel, this.arrastrando ? 0 : Math.max(-.05, Math.min(.05, this.v / TAU / 60)));
      gl.uniform1f(U.mezcla, this.mezcla); gl.uniform3fv(U.luz, this.luz); gl.uniform3fv(U.tinte, this.tinte);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.x.clearRect(0, 0, w, h); this.x.drawImage(lienzo, 0, lienzo.height - h, w, h, 0, 0, w, h); return true;
    }
    // arrastrar para girar, flechas del teclado y toque para ver el dorso
    interactiva(alCambiar) {
      const c = this.c; let x0, a0, m0, movio;
      const avisar = () => { c.setAttribute('aria-valuenow', Math.round(((this.meta % TAU + TAU) % TAU) / TAU * 360)); c.setAttribute('aria-valuetext', this.dorso() ? 'Etiqueta trasera' : 'Etiqueta frontal'); alCambiar?.(this.dorso()); };
      c.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; a0 = this.ang; m0 = this.meta; movio = false; this.arrastrando = true; this.v = 0; c.setPointerCapture(e.pointerId); pedir(); });
      c.addEventListener('pointermove', e => {
        if (!this.arrastrando) return; const d = e.clientX - x0; if (Math.abs(d) > 5) movio = true;
        const n = a0 - d / c.getBoundingClientRect().width * Math.PI * 1.15; this.v = (n - this.ang) * 40; this.ang = n; this.sucia = true; pedir();
      });
      const soltar = e => {
        if (!this.arrastrando) return; this.arrastrando = false;
        const toque = e.type === 'pointerup' && !movio; this.meta = toque ? m0 + Math.PI : Math.round((this.ang + Math.max(-1, Math.min(1, this.v * .16))) / Math.PI) * Math.PI;
        if (quieto.matches) { this.ang = this.meta; this.v = 0; } avisar(); pedir();
      };
      c.addEventListener('pointerup', soltar); c.addEventListener('pointercancel', soltar);
      c.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); this.girarA((e.shiftKey ? Math.round(this.meta / Math.PI) * Math.PI + d * Math.PI : this.meta + d * TAU / 24)); avisar(); });
      this.avisar = avisar; avisar();
    }
  }
  function cuadro(t) {
    pedido = 0; if (!listo) return; const dt = Math.min(.034, (t - antes) / 1000 || .016); antes = t; let sigue = false;
    lista.forEach(b => { if (!b.c.isConnected) { lista.delete(b); return; } if (!b.visible) return; b.paso(dt); if (b.sucia) { b.sucia = false; b.dibujar(); sigue = true; } if (b.arrastrando) sigue = true; });
    if (sigue) pedir();
  }
  function pedir() { if (!pedido && listo) pedido = requestAnimationFrame(cuadro); }
  if (matchMedia('(hover: hover)').matches && !quieto.matches) addEventListener('pointermove', e => { puntero.x = e.clientX / innerWidth * 2 - 1; puntero.y = e.clientY / innerHeight * 2 - 1; pedir(); }, { passive: true });
  const api = { iniciar, ponerEtiqueta, soltar, Botella, tiene: id => etiquetas.get(id), get listo() { return listo; }, get gl() { return gl; }, quieto };
  return api;
})();
