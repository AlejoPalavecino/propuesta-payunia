{
const $ = i => document.getElementById(i), $$ = v => '$' + v.toLocaleString('es-AR'), por = i => CERVEZAS.find(e => e.id === i);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const corto = e => e.corto || e.nombre, quieto = Botellas.quieto, chico = matchMedia('(max-width:700px)');
let actual = 0, pack = [], cart = [], principal, izq, der, tt;
try { cart = JSON.parse(localStorage.payunia || '[]').filter(x => x && x.n && x.q > 0); } catch {}
const guardar = () => { try { localStorage.payunia = JSON.stringify(cart); } catch {} };
const contar = a => CERVEZAS.map(e => [e.nombre, a.filter(i => i === e.id).length]).filter(x => x[1]).map(x => x[1] + ' ' + x[0]).join(', ');
const toast = s => { const t = $('toast'); t.textContent = s; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2600); };
const sumar = (n, d, p) => { const x = cart.find(c => c.n === n && c.d === d); x ? x.q++ : cart.push({ n, d, p, q: 1 }); guardar(); pedido(); const b = $('abrir'); b.classList.remove('late'); void b.offsetWidth; b.classList.add('late'); };
// una botella chica: lienzo en 3D, o foto fija si el navegador no tiene WebGL
const mini = id => document.documentElement.classList.contains('sin3d') ? `<img src="img/fijas/${id}.webp" alt="">` : `<canvas data-b="${id}"></canvas>`;
const montar = raiz => raiz.querySelectorAll('canvas[data-b]').forEach(c => { if (!c.obj) { c.obj = new Botellas.Botella(c, c.dataset.b, { tinte: por(c.dataset.b).cielo }); } });

/* carga con progreso real */
const PASES = { izq: 'izq', der: 'der', atr: 'atr', dif: 'difusa', bri: 'brillo', alfa: 'alfa' };
async function mapa(url, alPeso) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await r.blob(); alPeso?.(b.size);
  return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
async function cargar() {
  const urls = [...Object.values(PASES).map(n => `img/botella/${n}.webp`), ...CERVEZAS.map(e => `img/etiquetas/${e.id}-s.webp`)];
  let hechos = 0; const total = urls.length + 3;
  const avance = () => { hechos++; const p = Math.round(hechos / total * 100); $('nivel').style.transform = `translateY(${108 - p * 1.12}%)`; $('porc').textContent = p + '%'; $('carga').setAttribute('aria-valuenow', p); };
  const imagen = s => { const i = document.querySelector(s); return i.decode().catch(() => {}).then(avance); };
  const [m] = await Promise.all([Promise.all(urls.map(u => mapa(u, avance))), imagen('.lejos img'), imagen('.cerca img'), document.fonts.load('40px League').then(avance)]);
  Botellas.iniciar(Object.fromEntries(Object.keys(PASES).map((k, i) => [k, m[i]])));
  CERVEZAS.forEach((e, i) => Botellas.ponerEtiqueta(e.id, m[6 + i], false));
}
const nitida = id => { if (Botellas.listo && !Botellas.tiene(id)?.grande) mapa(`img/etiquetas/${id}.webp`).then(m => { Botellas.ponerEtiqueta(id, m, true); Botellas.soltar([CERVEZAS[actual].id, principal?.previa]); }).catch(() => {}); };

/* vitrina */
function ajustarGigante() {
  const g = $('gigante'), s = g.firstElementChild, v = $('vitrina'); g.style.fontSize = '100px';
  const w = s.offsetWidth || 1; g.style.fontSize = Math.min((v.clientWidth - (chico.matches ? 24 : 80)) / w * 100, v.clientHeight * (chico.matches ? .30 : .62)) + 'px';
}
function lupa() { const c = $('escenario'), v = $('vitrina'), k = Math.min(v.clientWidth * .98 / c.offsetWidth, chico.matches ? 2.65 : 2.05); v.style.setProperty('--lupa', Math.max(1.2, k).toFixed(3)); return k; }
function mirar(d) {
  $('vitrina').classList.toggle('dorso', d); $('dorso').textContent = d ? 'Volver al frente' : 'Girar y leer el dorso';
  const e = CERVEZAS[actual]; $('vfra').textContent = d ? `Servir entre ${e.temp.replace(' a ', ' y ')}. Va con ${e.va[0].toLowerCase() + e.va.slice(1)}.` : e.frase; fija();
  if (principal) { principal.nitidez = d ? Math.max(1.2, lupa()) : 1; principal.sucia = true; nitida(CERVEZAS[actual].id); }
}
const fija = () => { if (document.documentElement.classList.contains('sin3d')) $('fija').src = `img/fijas/${CERVEZAS[actual].id}${$('vitrina').classList.contains('dorso') ? '-dorso' : ''}.webp`; };
// sin WebGL, o si el teléfono lo corta: fotos fijas del mismo render
function respaldo() {
  document.documentElement.classList.add('sin3d'); principal = izq = der = null; fija();
  document.querySelectorAll('canvas[data-b]').forEach(c => { const i = new Image(); i.src = `img/fijas/${c.dataset.b}.webp`; i.alt = ''; c.replaceWith(i); });
}
Botellas.alPerder = respaldo;
function ver(i, vuelta) {
  const n = CERVEZAS.length, antes = actual; actual = (i + n) % n; const e = CERVEZAS[actual], g = $('gigante'), v = $('vitrina');
  vuelta ??= (actual - antes + n) % n <= n / 2 ? 1 : -1;
  v.style.setProperty('--cielo', e.cielo); v.style.setProperty('--color', e.color);
  const texto = () => { g.firstElementChild.textContent = corto(e); ajustarGigante(); g.classList.remove('sale'); };
  if (antes === actual || quieto.matches) texto(); else { g.classList.add('sale'); clearTimeout(g.t); g.t = setTimeout(texto, 190); }
  $('vnom').textContent = e.nombre; $('vpre').textContent = $$(TIENDA.botella); fija(); $('fija').alt = 'Botella de ' + e.nombre;
  document.querySelectorAll('#estilos button').forEach((b, k) => { b.setAttribute('aria-pressed', k === actual); if (k === actual && chico.matches) b.parentNode.scrollTo({ left: b.offsetLeft - 90, behavior: quieto.matches ? 'auto' : 'smooth' }); });
  const a = CERVEZAS[(actual + n - 1) % n], s = CERVEZAS[(actual + 1) % n]; $('ant').ariaLabel = 'Ver ' + a.nombre; $('sig').ariaLabel = 'Ver ' + s.nombre;
  mirar(false); principal?.cambiar(e.id, e.cielo, vuelta); principal?.avisar(); izq?.cambiar(a.id, a.cielo, vuelta); der?.cambiar(s.id, s.cielo, vuelta); nitida(e.id); controles();
}
$('estilos').innerHTML = CERVEZAS.map((e, i) => `<button type="button" data-ver="${e.id}" style="--p:${e.color}">${corto(e)}</button>`).join('');
$('ant').onclick = () => ver(actual - 1, -1); $('sig').onclick = () => ver(actual + 1, 1);
$('dorso').onclick = () => { const d = !$('vitrina').classList.contains('dorso'); principal?.girarA(principal.meta + Math.PI); principal?.avisar(); mirar(principal ? principal.dorso() : d); };
$('valpack').onclick = ev => meter(CERVEZAS[actual].id, $('principal'));
addEventListener('resize', () => { ajustarGigante(); lupa(); });
let ult = false; addEventListener('scroll', () => { if (ult || quieto.matches || scrollY > innerHeight * 1.2) return; ult = true; requestAnimationFrame(() => { ult = false; document.querySelectorAll('.vitrina [data-prof]').forEach(c => c.style.transform = `translateY(${scrollY * c.dataset.prof}px)`); $('gigante').style.transform = `translateY(${scrollY * .28}px)`; }); }, { passive: true });

/* desplazamiento suave: la rueda del mouse avanza con inercia y los enlaces viajan hasta su sección.
   El touchpad y el dedo ya son suaves de fábrica, así que no se tocan. */
let viaje = 0, meta = null, y = 0, puesto = 0;
const tope = () => document.documentElement.scrollHeight - innerHeight, poner = v => { y = v; scrollTo({ top: v, behavior: 'instant' }); puesto = scrollY; };
const frenar = () => { cancelAnimationFrame(viaje); viaje = 0; meta = null; };
function irA(el) {
  const destino = () => Math.max(0, Math.min(tope(), el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) - 60));
  frenar(); if (quieto.matches) return poner(destino());
  const de = scrollY, dura = Math.min(1500, 700 + Math.abs(destino() - de) * .16); let t0; puesto = de;
  const paso = t => { t0 ??= t; if (Math.abs(scrollY - puesto) > 2) return frenar(); const p = Math.min(1, (t - t0) / dura), k = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; poner(de + (destino() - de) * k); viaje = p < 1 ? requestAnimationFrame(paso) : 0; };
  viaje = requestAnimationFrame(paso);
}
addEventListener('wheel', e => {
  const mouse = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && e.wheelDeltaY % 120 === 0);
  if (!mouse || e.ctrlKey || e.shiftKey || e.defaultPrevented || quieto.matches || $('dlg').open) { if (viaje) frenar(); return; }
  e.preventDefault(); if (meta === null) { frenar(); y = puesto = scrollY; }
  meta = Math.max(0, Math.min(tope(), (meta ?? y) + e.deltaY * (e.deltaMode === 1 ? 40 : 1)));
  if (viaje) return; let ta;
  const paso = t => { const dt = Math.min(50, t - (ta ?? t - 16)); ta = t; if (Math.abs(scrollY - puesto) > 2) return frenar();
    poner(y + (meta - y) * (1 - Math.exp(-dt / 120))); if (Math.abs(meta - y) < .5) { poner(meta); return frenar(); } viaje = requestAnimationFrame(paso); };
  viaje = requestAnimationFrame(paso);
}, { passive: false });
['pointerdown', 'touchstart', 'keydown'].forEach(n => addEventListener(n, () => viaje && frenar(), { passive: true }));
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), el = a && $(a.hash.slice(1)); if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); history.pushState(null, '', a.hash); irA(el); el.tabIndex = -1; el.focus({ preventScroll: true });
});

/* pack */
$('estante').innerHTML = CERVEZAS.map(e => `<li><button type="button" data-add="${e.id}" aria-label="Sumar ${e.nombre} al pack">${mini(e.id)}<span>${corto(e)}</span></button></li>`).join('');
$('slots').innerHTML = Array.from({ length: 6 }, (_, i) => `<button type="button" data-q="${i}" style="left:${(50 + (i - 2.5) * 15.3 - 7.475).toFixed(2)}%" disabled aria-label="Lugar ${i + 1} libre"></button>`).join('');
function verPack() {
  [...$('slots').children].forEach((b, i) => { const e = por(pack[i]); b.disabled = !e; b.ariaLabel = e ? 'Quitar ' + e.nombre : `Lugar ${i + 1} libre`;
    if (b.dataset.id !== (pack[i] || '')) { b.dataset.id = pack[i] || ''; b.innerHTML = e ? mini(e.id) : ''; if (Botellas.listo) montar(b); } });
  const f = 6 - pack.length;
  $('estado').textContent = f === 6 ? 'El cajón está vacío: entran seis botellas.' : f ? `${f === 1 ? 'Falta 1 botella' : `Faltan ${f} botellas`}. Tocá una del cajón para sacarla.` : 'Pack completo. Tocá una botella si querés cambiarla.';
  $('sumapack').textContent = `Sumar el pack, ${$$(TIENDA.pack)}`; $('sumapack').setAttribute('aria-disabled', !!f); $('surtido').textContent = f ? (f === 6 ? 'Elegir por mí' : 'Completar por mí') : 'Vaciar el cajón';
}
function meter(id, desde) {
  if (pack.length > 5) return toast('El cajón ya tiene seis. Sumalo al pedido o sacá una.');
  pack.push(id); verPack(); const s = $('slots').children[pack.length - 1], v = desde?.getBoundingClientRect(), h = s.getBoundingClientRect();
  if (desde === $('principal')) return toast(`${por(id).nombre} al cajón: ${pack.length} de 6.`);
  if (!v || quieto.matches || !Botellas.listo || !desde.width) return;
  // la botella vuela en arco del estante al cajón
  const c = document.createElement('canvas'); c.className = 'vuela'; c.width = desde.width; c.height = desde.height; c.getContext('2d').drawImage(desde, 0, 0); c.style.width = v.width + 'px'; c.style.height = v.height + 'px'; document.body.append(c); s.style.opacity = 0;
  const k = h.width / v.width, mx = (v.left + h.left) / 2, my = Math.min(v.top, h.top) - 60;
  const an = c.animate([{ transform: `translate(${v.left}px,${v.top}px)`, easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: `translate(${mx}px,${my}px) scale(${(1 + k) / 2}) rotate(${h.left > v.left ? 7 : -7}deg)`, easing: 'cubic-bezier(.4,0,.8,.8)' }, { transform: `translate(${h.left}px,${h.top}px) scale(${k})` }], { duration: 520 });
  an.onfinish = an.oncancel = () => { c.remove(); s.style.opacity = ''; s.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2.5%)' }, { transform: 'translateY(0)' }], { duration: 160 }); };
}
$('surtido').onclick = () => { if (pack.length === 6) pack = []; else { const r = CERVEZAS.filter(e => !e.sin && !pack.includes(e.id)); while (pack.length < 6) pack.push((r.shift() || CERVEZAS[0]).id); } verPack(); };
$('sumapack').onclick = () => { if (pack.length < 6) return toast('Completá las seis botellas para sumar el pack.'); sumar('Pack de 6', contar(pack), TIENDA.pack); pack = []; verPack(); abrir(); };

/* regalo y barriles */
const op = CERVEZAS.map(e => `<option value="${e.id}">${e.nombre}</option>`).join('');
$('tres').innerHTML = ['ipa', 'frutos', 'cream'].map((v, i) => `<label for="r${i}"><span class="sr">Cerveza ${i + 1}</span><select id="r${i}">${op.replace(`"${v}"`, `"${v}" selected`)}</select></label>`).join('');
$('estb').innerHTML = CERVEZAS.filter(e => !e.sin).map(e => `<option>${e.nombre}</option>`).join('');
$('lit').innerHTML = [20, 30, 50].map((l, i) => `<label><input type="radio" name="l" value="${l}" ${i === 1 ? 'checked' : ''}><img src="img/barril${l}.webp" width="780" height="900" alt="" loading="lazy"><b>${l} litros</b><span>${l * 2} vasos de medio litro</span></label>`).join('');
$('pest').textContent = $$(TIENDA.estuche);
{ const h = new Date(); $('fecha').min = [h.getFullYear(), h.getMonth() + 1, h.getDate()].map(x => String(x).padStart(2, 0)).join('-'); }
$('fregalo').onsubmit = e => { e.preventDefault(); const t = $('dedi').value.trim(); sumar('Estuche de regalo con vaso', contar([0, 1, 2].map(i => $('r' + i).value)) + (t ? `. Tarjeta: "${t}"` : ''), TIENDA.estuche); $('dedi').value = ''; abrir(); };
$('fbarril').onsubmit = e => { e.preventDefault(); const f = $('fecha').value.split('-').reverse().join('/'); sumar(`Barril de ${document.querySelector('[name=l]:checked').value} L`, `${$('estb').value}, para ${$('para').value.toLowerCase()}${f ? `, ${f}` : ''}`, 0); abrir(); };

/* pedido */
const cantidad = (i, n) => `<span class="cant"><button type="button" data-c="${i}" data-s="-1" aria-label="Quitar uno${n}">−</button><output>${cart[i].q}</output><button type="button" data-c="${i}" data-s="1" aria-label="Sumar uno${n}">+</button></span>`;
function controles() { const e = CERVEZAS[actual], i = cart.findIndex(c => c.n === e.nombre && c.p === TIENDA.botella); $('vctl').dataset.ctl = e.id; $('vctl').innerHTML = i < 0 ? `<button type="button" class="sumar" data-suelta="${e.id}" aria-label="Sumar una botella suelta de ${e.nombre}">Una suelta</button>` : cantidad(i, ' de ' + e.nombre); }
function pedido() {
  $('n').textContent = cart.reduce((a, c) => a + c.q, 0);
  $('items').innerHTML = cart.map((c, i) => `<li><b>${esc(c.n)}</b><b>${c.p ? $$(c.p * c.q) : 'A cotizar'}</b><small>${esc(c.d)}</small><span></span>${cantidad(i, '')}</li>`).join('');
  $('total').textContent = $$(cart.reduce((a, c) => a + c.p * c.q, 0)); $('vacio').hidden = !!cart.length; $('fped').hidden = !cart.length; controles();
}
function mensaje() {
  const en = $('envio').checked, cot = cart.some(c => !c.p), nota = $('nota').value.trim();
  return ['¡Hola, Payunia! Quiero hacer este pedido:', '', ...cart.map(c => `${c.q} x ${c.n}${c.d ? ` (${c.d})` : ''}: ${c.p ? $$(c.p * c.q) : 'a cotizar'}`), '', `Total: ${$('total').textContent}${cot ? ' + lo que hay que cotizar' : ''}`, en ? `Envío a: ${$('dir').value.trim()} (costo a confirmar)` : 'Retiro en Los Corralitos', `Nombre: ${$('nom').value.trim()}`, ...(nota ? [`Aclaraciones: ${nota}`] : []), 'Mayor de 18 años: sí'].join('\n');
}
const paso = l => { $('listo').hidden = !l; $('dt').textContent = l ? 'Pedido armado' : 'Tu pedido'; if (l) $('fped').hidden = true; else pedido(); $('dlg').scrollTop = 0; };
const abrir = () => { paso(false); $('dlg').showModal(); };
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ver) ver(CERVEZAS.findIndex(e => e.id === d.ver)); else if (d.add) meter(d.add, b.querySelector('canvas')); else if (d.q) { pack.splice(+d.q, 1); verPack(); }
  else if (d.suelta) { sumar(por(d.suelta).nombre, 'botella de 500 ml', TIENDA.botella); document.querySelector('#vctl button:last-of-type').focus(); }
  else if (d.c) { const en = b.closest('#vctl') ? '#vctl' : '#items', c = cart[d.c]; c.q += +d.s; if (c.q < 1) cart.splice(d.c, 1); guardar(); pedido(); (document.querySelector(`${en} [data-c="${d.c}"][data-s="${d.s}"]`) || document.querySelector(`${en} button`) || $('cerrar')).focus(); }
});
$('abrir').onclick = abrir; $('cerrar').onclick = () => $('dlg').close(); $('irpack').onclick = () => { $('dlg').close(); irA($('pack')); }; $('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };
document.querySelectorAll('[name=ent]').forEach(r => r.onchange = () => $('ldir').hidden = !$('envio').checked);
$('fped').onsubmit = e => { e.preventDefault();
  const f = $('envio').checked && !$('dir').value.trim() ? ['dir', 'Escribí la dirección para el envío.'] : !$('nom').value.trim() ? ['nom', 'Escribí tu nombre para identificar el pedido.'] : !$('may').checked ? ['may', 'Confirmá que sos mayor de 18 años para pedir.'] : 0;
  $('err').hidden = !f; if (f) { $('err').textContent = f[1]; $(f[0]).focus(); return; }
  const m = mensaje(); $('msg').textContent = m; $('wa').href = `https://wa.me/${TIENDA.whatsapp}?text=${encodeURIComponent(m)}`; paso(true); };
$('volver').onclick = () => paso(false);

/* arranque */
const mostrar = () => { $('carga').classList.add('fin'); setTimeout(() => document.documentElement.classList.remove('cargando'), quieto.matches ? 0 : 900); };
setTimeout(mostrar, 10000); // con mala señal no se retiene a nadie: la página abre y las botellas llegan después
verPack(); pedido(); ver(0);
document.fonts.ready.then(ajustarGigante);
(async () => {
  try {
    await cargar();
    const n = CERVEZAS.length, e = CERVEZAS[actual];
    principal = new Botellas.Botella($('principal'), e.id, { tinte: e.cielo, sigueLuz: true, ang: quieto.matches ? 0 : -Math.PI * 2.5 }); principal.interactiva(mirar);
    izq = new Botellas.Botella($('ant').firstChild, CERVEZAS[(actual + n - 1) % n].id); der = new Botellas.Botella($('sig').firstChild, CERVEZAS[(actual + 1) % n].id);
    montar(document);
  } catch (err) {
    console.warn('Botellas en modo foto:', err.message); respaldo();
  }
  lupa(); nitida(CERVEZAS[actual].id); mostrar();
})();
}
