const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Menú móvil */
const menu = $('.menu'), nav = $('.nav');
const abrir = v => { menu.setAttribute('aria-expanded', v); nav.classList.toggle('abierto', v); };
menu.addEventListener('click', () => abrir(menu.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('abierto')) { abrir(false); menu.focus(); }
});
nav.addEventListener('click', e => { if (e.target.closest('a')) abrir(false); });

/* Títulos: cada palabra entra por separado */
$$('[data-pal]').forEach(t => {
  let n = 0;
  const partir = nodo => [...nodo.childNodes].forEach(h => {
    if (h.nodeType === 1) return partir(h);
    if (h.nodeType !== 3) return;
    const f = document.createDocumentFragment();
    h.data.split(/(\s+)/).forEach(p => {
      if (!p.trim()) { if (p) f.append(' '); return; }
      const s = document.createElement('span');
      s.className = 'pal'; s.style.setProperty('--n', n++); s.textContent = p;
      f.append(s);
    });
    h.replaceWith(f);
  });
  partir(t);
});

/* Aparición al desplazarse */
const vigia = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('on'); vigia.unobserve(e.target); }
}), { threshold: 0.08 });
$$('[data-ver],[data-pal]').forEach(e => vigia.observe(e));

/* Barra de avance de lectura */
const barra = $('.barra');
const avance = () => {
  const t = document.documentElement.scrollHeight - innerHeight;
  barra.style.transform = `scaleX(${t > 0 ? scrollY / t : 0})`;
};
addEventListener('scroll', avance, { passive: true });
avance();

/* Fondo: hojas de papel que suben despacio */
(() => {
  const c = $('#fondo'), x = c.getContext('2d');
  const tonos = ['0,36,77', '212,42,36', '30,150,215', '0,128,58'];
  let w, h, hojas = [], id = 0;
  const medir = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    const antes = w;
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
    if (antes !== w) hojas = Array.from({ length: w < 700 ? 9 : 18 }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h, t: 26 + Math.random() * 54,
      v: 7 + Math.random() * 13, g: Math.random() * 6.28, k: (Math.random() - .5) * .16, c: tonos[i % 4]
    }));
    pintar(0);
  };
  const pintar = dt => {
    x.clearRect(0, 0, w, h);
    for (const o of hojas) {
      o.y -= o.v * dt; o.g += o.k * dt;
      if (o.y < -120) { o.y = h + 120; o.x = Math.random() * w; }
      const a = o.t, b = a * 1.35, p = a * .28;
      x.save();
      x.translate(o.x + Math.sin(o.y / 130) * 22, o.y); x.rotate(o.g);
      x.strokeStyle = `rgba(${o.c},.14)`; x.fillStyle = `rgba(${o.c},.035)`; x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(-a / 2, -b / 2); x.lineTo(a / 2 - p, -b / 2); x.lineTo(a / 2, -b / 2 + p);
      x.lineTo(a / 2, b / 2); x.lineTo(-a / 2, b / 2); x.closePath(); x.fill();
      x.moveTo(a / 2 - p, -b / 2); x.lineTo(a / 2 - p, -b / 2 + p); x.lineTo(a / 2, -b / 2 + p);
      for (let i = 0; i < 3; i++) { x.moveTo(-a * .3, i * b * .17 - b * .05); x.lineTo(a * (i === 2 ? .05 : .3), i * b * .17 - b * .05); }
      x.stroke(); x.restore();
    }
  };
  let ult = 0;
  const ciclo = t => { pintar(Math.min((t - ult) / 1000, .05)); ult = t; id = requestAnimationFrame(ciclo); };
  medir();
  addEventListener('resize', medir);
  if (calma) return;
  id = requestAnimationFrame(ciclo);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(id);
    if (!document.hidden) id = requestAnimationFrame(ciclo);
  });
})();

/* Archivador de la portada */
const arch = $('.arch');
if (arch) {
  const datos = {
    Ene: ['Enero', 'recibo_agua', 'soporte_curso', 'factura_internet'],
    Feb: ['Febrero', 'recibo_luz', 'comprobante_arriendo', 'cita_control'],
    Mar: ['Marzo', 'recibo_agua', 'certificado_estudio', 'factura_telefono'],
    Abr: ['Abril', 'recibo_gas', 'comprobante_matricula', 'factura_internet'],
    May: ['Mayo', 'recibo_luz', 'garantia_nevera', 'soporte_envio'],
    Jun: ['Junio', 'recibo_agua', 'comprobante_arriendo', 'constancia_taller']
  };
  const lista = $('.arch-hojas'), out = $('output', arch), bs = $$('.meses button', arch);
  const mostrar = b => {
    const [nombre, ...docs] = datos[b.dataset.mes], num = String(bs.indexOf(b) + 1).padStart(2, '0');
    bs.forEach(o => o.setAttribute('aria-pressed', o === b));
    out.textContent = `${num}-${nombre.toLowerCase()}`;
    lista.replaceChildren(...docs.map(d => {
      const li = document.createElement('li'); li.textContent = `${num}_${d}.pdf`; return li;
    }));
  };
  bs.forEach(b => b.addEventListener('click', () => mostrar(b)));
}

/* Carrusel: funciona con la cantidad de láminas que haya en el HTML */
const car = $('.carrusel');
if (car) {
  const pista = $('.pista', car), lam = $$('.lamina', car), puntos = $('.puntos', car), pausa = $('[data-pausa]', car);
  let i = 0, corre = !calma, encima = false;
  const ir = n => {
    n = (n + lam.length) % lam.length;
    pista.scrollTo({ left: n * pista.clientWidth, behavior: calma ? 'auto' : 'smooth' });
  };
  lam.forEach((_, n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `Ver imagen ${n + 1}`);
    b.addEventListener('click', () => ir(n));
    puntos.append(b);
  });
  const marcar = () => {
    lam.forEach((l, n) => l.classList.toggle('activa', n === i));
    [...puntos.children].forEach((b, n) => b.setAttribute('aria-current', n === i));
  };
  pista.addEventListener('scroll', () => {
    const n = Math.round(pista.scrollLeft / pista.clientWidth);
    if (n !== i) { i = n; marcar(); }
  }, { passive: true });
  $('[data-ant]', car).addEventListener('click', () => ir(i - 1));
  $('[data-sig]', car).addEventListener('click', () => ir(i + 1));
  const estado = () => {
    pausa.setAttribute('aria-label', corre ? 'Pausar el carrusel' : 'Reanudar el carrusel');
    $('path', pausa).setAttribute('d', corre ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z');
  };
  pausa.addEventListener('click', () => { corre = !corre; estado(); });
  car.addEventListener('mouseenter', () => encima = true);
  car.addEventListener('mouseleave', () => encima = false);
  setInterval(() => {
    if (corre && !encima && !document.hidden && !pista.contains(document.activeElement)) ir(i + 1);
  }, 6000);
  addEventListener('resize', () => pista.scrollTo({ left: i * pista.clientWidth, behavior: 'instant' }));
  marcar(); estado();
}

/* Copiar texto */
const copiar = async (texto, aviso, que = 'Nombre') => {
  try { await navigator.clipboard.writeText(texto); aviso.textContent = `${que} copiado.`; }
  catch { aviso.textContent = 'Tu navegador no permitió copiar. Puedes seleccionar el texto y copiarlo a mano.'; }
};

/* Generador de nombres de archivo: trabaja dentro del navegador, sin enviar datos */
const taller = $('#nombrador');
if (taller) {
  const hoy = new Date(), anio = taller.elements.anio;
  for (let a = hoy.getFullYear() + 1; a >= hoy.getFullYear() - 6; a--) anio.add(new Option(a, a));
  anio.value = hoy.getFullYear();
  taller.elements.mes.selectedIndex = hoy.getMonth();
  const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pintar = () => {
    const m = taller.elements.mes, num = String(m.selectedIndex + 1).padStart(2, '0');
    const con = limpio(taller.elements.concepto.value) || 'concepto';
    $('#nombre').textContent = `${anio.value}-${num}_${taller.elements.tipo.value}_${con}.pdf`;
    $('#ruta').textContent = `Carpeta sugerida: Documentos / ${anio.value} / ${num}-${m.value}`;
    $('#copiado').textContent = '';
  };
  taller.addEventListener('input', pintar);
  taller.addEventListener('submit', e => { e.preventDefault(); copiar($('#nombre').textContent, $('#copiado')); });
  pintar();
}

/* Contacto: prepara un mensaje en la aplicación de correo de la persona */
const form = $('#mensaje');
if (form) form.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(form);
  const cuerpo = `${d.get('texto')}\n\nNombre: ${d.get('nombre')}\nCorreo: ${d.get('correo')}`;
  location.href = `${form.getAttribute('action')}?subject=${encodeURIComponent(d.get('asunto'))}&body=${encodeURIComponent(cuerpo)}`;
  $('.estado', form).textContent = 'Preparamos el mensaje en tu aplicación de correo. Falta que lo envíes desde allí. Si no se abrió, escríbenos a la dirección que aparece en esta página.';
});
const botonCorreo = $('#copiar-correo');
if (botonCorreo) botonCorreo.addEventListener('click', () => copiar($('#correo').textContent, $('.estado', form), 'Correo'));
