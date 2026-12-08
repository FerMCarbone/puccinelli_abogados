const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const animar = root.classList.contains('js-anim') && !reducedMotion && 'IntersectionObserver' in window;
if (!animar) root.classList.remove('js-anim');
window.__animLista = true;

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* Encabezado: se vuelve sólido y más bajo al avanzar, con una línea de progreso de lectura */
const header = document.getElementById('siteHeader');
const progresoBarra = document.getElementById('progresoBarra');
const waFlotante = document.getElementById('waFlotante');
const contacto = document.getElementById('contacto');

/* Menú móvil */
const menuToggle = document.getElementById('menuToggle');
const navMobile = document.getElementById('navMobile');

function setMenu(open) {
  navMobile.classList.toggle('open', open);
  header.classList.toggle('menu-abierto', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}

if (menuToggle && navMobile) {
  menuToggle.addEventListener('click', () => setMenu(!navMobile.classList.contains('open')));
  navMobile.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });
}

/* Submenús */
const navItems = document.querySelectorAll('.nav-item');

function closeNavItem(item) {
  item.classList.remove('open');
  item.querySelector('.nav-toggle').setAttribute('aria-expanded', 'false');
}

navItems.forEach((item) => {
  const toggle = item.querySelector('.nav-toggle');
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = item.classList.contains('open');
    navItems.forEach((other) => {
      if (other !== item) closeNavItem(other);
    });
    item.classList.toggle('open', !isOpen);
    toggle.setAttribute('aria-expanded', String(!isOpen));
  });
});

document.addEventListener('click', (e) => {
  navItems.forEach((item) => {
    if (!item.contains(e.target)) closeNavItem(item);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  navItems.forEach((item) => {
    if (item.classList.contains('open')) {
      closeNavItem(item);
      if (item.contains(document.activeElement)) item.querySelector('.nav-toggle').focus();
    }
  });
  if (navMobile && navMobile.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

/* Preguntas frecuentes */
document.querySelectorAll('.faq-question').forEach((button) => {
  button.addEventListener('click', () => {
    const item = button.closest('.faq-item');
    const open = !item.classList.contains('open');
    item.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  });
});

/* Formulario de consulta */
const contactForm = document.getElementById('contactForm');
const formSent = document.getElementById('formSent');
const formError = document.getElementById('formError');

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = new FormData(contactForm);
    const nombre = (data.get('nombre') || '').toString().trim();
    const area = (data.get('area') || '').toString().trim();
    data.set('subject', `Consulta legal — ${area} — ${nombre}`);

    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando consulta…';
    formError.hidden = true;

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      });
      const result = await response.json();

      if (result.success) {
        contactForm.hidden = true;
        formSent.hidden = false;
        formSent.focus();
        document.dispatchEvent(new CustomEvent('consulta:enviada'));
      } else {
        throw new Error(result.message || 'Error al enviar');
      }
    } catch (err) {
      formError.hidden = false;
      document.dispatchEvent(new CustomEvent('consulta:error'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

/* Carrusel de reseñas */
function setupCarousel(trackId, prevId, nextId, dotsId) {
  const track = document.getElementById(trackId);
  const prevBtn = document.getElementById(prevId);
  const nextBtn = document.getElementById(nextId);
  const dotsContainer = document.getElementById(dotsId);
  if (!track || !prevBtn || !nextBtn || !dotsContainer) return;

  const zona = track.closest('section') || track.parentElement;
  const cards = [...track.children];
  let dots = [];

  function step() {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return { cardWidth: cards[0].getBoundingClientRect().width + gap, gap };
  }

  function cardsPerView() {
    const { cardWidth, gap } = step();
    return Math.max(1, Math.round((track.clientWidth + gap) / cardWidth));
  }

  function goTo(index) {
    const { cardWidth } = step();
    track.scrollTo({ left: index * cardWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  function buildDots() {
    dotsContainer.innerHTML = '';
    const reachable = Math.max(1, cards.length - cardsPerView() + 1);
    for (let i = 0; i < reachable; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Ir a la reseña ${i + 1}`);
      dot.addEventListener('click', () => {
        goTo(i);
        restartAuto();
      });
      dotsContainer.appendChild(dot);
    }
    dots = [...dotsContainer.children];
    updateActiveDot();
  }

  function updateActiveDot() {
    const trackLeft = track.getBoundingClientRect().left;
    const maxIndex = dots.length - 1;
    let closestIndex = 0;
    let closestDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.getBoundingClientRect().left - trackLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = i;
      }
    });
    closestIndex = Math.min(closestIndex, maxIndex);
    dots.forEach((d, i) => d.classList.toggle('active', i === closestIndex));
  }

  let scrollTimeout;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(updateActiveDot, 100);
  });

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(buildDots, 150);
  });

  function scrollByCards(direction) {
    const { cardWidth } = step();
    const maxScroll = track.scrollWidth - track.clientWidth;
    const behavior = reducedMotion ? 'auto' : 'smooth';
    if (direction > 0 && track.scrollLeft >= maxScroll - 4) {
      track.scrollTo({ left: 0, behavior });
      return;
    }
    if (direction < 0 && track.scrollLeft <= 4) {
      track.scrollTo({ left: maxScroll, behavior });
      return;
    }
    track.scrollBy({ left: direction * cardWidth, behavior });
  }

  const AUTO_ADVANCE_MS = 3500;
  let autoTimer = null;

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function startAuto() {
    if (reducedMotion || autoTimer) return;
    autoTimer = setInterval(() => scrollByCards(1), AUTO_ADVANCE_MS);
  }

  function restartAuto() {
    stopAuto();
    startAuto();
  }

  prevBtn.addEventListener('click', () => { scrollByCards(-1); restartAuto(); });
  nextBtn.addEventListener('click', () => { scrollByCards(1); restartAuto(); });

  /* El avance automático se detiene mientras alguien lee o usa el carrusel */
  track.addEventListener('mouseenter', stopAuto);
  track.addEventListener('mouseleave', startAuto);
  zona.addEventListener('focusin', stopAuto);
  zona.addEventListener('focusout', (e) => {
    if (!zona.contains(e.relatedTarget)) startAuto();
  });
  track.addEventListener('touchstart', stopAuto, { passive: true });
  track.addEventListener('touchend', startAuto);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAuto();
    } else {
      startAuto();
    }
  });

  buildDots();
  startAuto();
}

setupCarousel('testimoniosTrack', 'testimoniosPrev', 'testimoniosNext', 'testimoniosDots');

/* Fotos: avisan cuando están listas para pintarse (cargadas y decodificadas). `forzar` pide la foto
   ya mismo aunque sea de carga diferida; `tope` evita que una foto que no llega deje algo sin mostrar. */
const cuandoFotoLista = (img, hacer, { forzar = false, tope = 0 } = {}) => {
  let hecho = false;
  const listo = () => {
    if (hecho) return;
    hecho = true;
    hacer();
  };
  const decodificar = () => {
    if (img.decode) img.decode().then(listo, listo);
    else listo();
  };
  if (img.complete) decodificar();
  else {
    if (forzar) img.loading = 'eager';
    img.addEventListener('load', decodificar, { once: true });
    img.addEventListener('error', listo, { once: true });
  }
  if (tope) setTimeout(listo, tope);
};

/* Las fotos de fondo entran con un fundido al terminar de cargar */
document.querySelectorAll('.banda-media img').forEach((img) => {
  cuandoFotoLista(img, () => img.classList.add('cargada'));
});

/* Aparición de bloques al entrar en pantalla. Un bloque con foto espera a que la foto esté lista:
   si no, el efecto corre en vacío y la imagen aparece de golpe después. */
const revelables = [...document.querySelectorAll('[data-reveal]')];
if (animar && revelables.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const foto = el.querySelector('img');
      const mostrar = () => el.classList.add('visto');
      if (foto) cuandoFotoLista(foto, mostrar, { forzar: true, tope: 8000 });
      else mostrar();
      observer.unobserve(el);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -7% 0px' });
  revelables.forEach((el) => observer.observe(el));
}

/* Mapa de alcance. Los rumbos se trazan desde Rosario cuando buena parte del mapa está a la vista,
   y al pasar el mouse por un país o por su nombre se resaltan juntos el país, su rumbo y su nombre. */
const mapaAlcance = document.querySelector('.mapa-alcance');
if (mapaAlcance) {
  const marcables = [...mapaAlcance.querySelectorAll('[data-pais]')];
  const marcar = (pais) => marcables.forEach((el) => el.classList.toggle('activo', el.dataset.pais === pais));
  mapaAlcance.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-pais]');
    marcar(el ? el.dataset.pais : null);
  });
  mapaAlcance.addEventListener('pointerleave', () => marcar(null));

  if (animar) {
    const observador = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) return;
      mapaAlcance.classList.add('visto');
      observador.disconnect();
    }, { threshold: 0.4 });
    observador.observe(mapaAlcance);
  }
}

/* Áreas: la línea de oro que la separa de la cita se traza una vez, cuando la unión entra en pantalla.
   También si la página se abre ya pasada la sección (recarga a mitad de página o enlace a #contacto). */
const areasSeccion = document.getElementById('areas');
if (animar && areasSeccion) {
  const observador = new IntersectionObserver((entries) => {
    /* Si llegan varios avisos juntos (página cargando), vale el último: es el estado actual */
    const entrada = entries[entries.length - 1];
    if (!entrada.isIntersecting && entrada.boundingClientRect.top > 0) return;
    areasSeccion.classList.add('filete-trazado');
    observador.disconnect();
  }, { rootMargin: '0px 0px -12% 0px' });
  observador.observe(areasSeccion);
}

/* Las fotos de más abajo se piden por adelantado, de a una y cuando el navegador está libre, para
   que ya estén al llegar con el scroll. No se hace con ahorro de datos ni en conexiones 2G. */
const conexion = navigator.connection;
if (!(conexion && (conexion.saveData || /2g/.test(conexion.effectiveType || '')))) {
  const adelantarFotos = () => {
    const pendientes = [...document.querySelectorAll('img[loading="lazy"]')];
    const siguiente = () => {
      const img = pendientes.shift();
      if (!img) return;
      const seguir = () => {
        if (window.requestIdleCallback) requestIdleCallback(siguiente, { timeout: 1500 });
        else setTimeout(siguiente, 200);
      };
      if (img.complete) {
        seguir();
        return;
      }
      img.addEventListener('load', seguir, { once: true });
      img.addEventListener('error', seguir, { once: true });
      img.loading = 'eager';
    };
    siguiente();
  };
  if (document.readyState === 'complete') adelantarFotos();
  else window.addEventListener('load', adelantarFotos, { once: true });
}

/* Los años de trayectoria se cuentan desde la fundación (data-desde, AAAA-MM-DD), así la cifra
   suma uno cada aniversario sin tocar el HTML. El número escrito en el HTML queda para quien no corre JS */
document.querySelectorAll('[data-desde]').forEach((el) => {
  const [anio, mes, dia] = el.dataset.desde.split('-').map(Number);
  const hoy = new Date();
  const yaCumplio = hoy.getMonth() + 1 > mes || (hoy.getMonth() + 1 === mes && hoy.getDate() >= dia);
  const anios = hoy.getFullYear() - anio - (yaCumplio ? 0 : 1);
  if (anios > 0) {
    el.dataset.contar = String(anios);
    el.textContent = String(anios);
  }
});

/* Cifras que cuentan hasta su valor */
const cifras = [...document.querySelectorAll('[data-contar]')];
if (animar && cifras.length) {
  const contar = (el) => {
    const fin = parseInt(el.dataset.contar, 10);
    const duracion = 1400;
    const inicio = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      el.textContent = Math.round(fin * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(paso);
    };
    el.textContent = '0';
    requestAnimationFrame(paso);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        contar(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });
  cifras.forEach((el) => observer.observe(el));
}

/* Todo lo que depende de la posición de la página se calcula una vez por cuadro */
const paralajes = animar ? [...document.querySelectorAll('[data-parallax]')] : [];
const procesoLista = document.getElementById('procesoLista');
const pasos = procesoLista ? [...procesoLista.children] : [];
let enCuadro = false;

function alDesplazar() {
  enCuadro = false;
  const y = window.scrollY;
  const vh = window.innerHeight;

  if (header) header.classList.toggle('fijo', y > 30);

  if (progresoBarra) {
    const total = document.documentElement.scrollHeight - vh;
    progresoBarra.style.setProperty('--p', total > 0 ? Math.min(1, y / total).toFixed(4) : '0');
  }

  if (waFlotante) {
    let visible = y > vh * 0.55;
    if (visible && contacto) {
      const r = contacto.getBoundingClientRect();
      if (r.top < vh * 0.55 && r.bottom > vh * 0.4) visible = false;
    }
    waFlotante.classList.toggle('visible', visible);
    /* Con el botón flotante a la vista, el WhatsApp del encabezado se retira: nunca hay dos */
    if (header) header.classList.toggle('con-flotante', visible);
  }

  if (paralajes.length && window.innerWidth > 760) {
    paralajes.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const velocidad = parseFloat(el.dataset.parallax) || 0.12;
      const desvio = (r.top + r.height / 2 - vh / 2) * -velocidad;
      el.style.transform = `translate3d(0, ${desvio.toFixed(1)}px, 0)`;
    });
  }

  if (animar && pasos.length) {
    const r = procesoLista.getBoundingClientRect();
    const avance = Math.max(0, Math.min(1, (vh * 0.82 - r.top) / (vh * 0.5)));
    procesoLista.style.setProperty('--avance', avance.toFixed(3));
    pasos.forEach((paso, i) => paso.classList.toggle('activo', avance >= i / pasos.length + 0.02));
  }
}

function pedirCuadro() {
  if (enCuadro) return;
  enCuadro = true;
  requestAnimationFrame(alDesplazar);
}

/* Intro del logo (solo portada, al abrirla o recargarla). El script del <head> decide si corre y
   cómo termina; acá solo se resuelve el viaje del logo grande hasta su lugar en el encabezado. */
const introLogo = document.getElementById('introLogo');
if (introLogo && root.classList.contains('intro') && !root.classList.contains('intro-fin')) {
  const destino = document.querySelector('.site-header .logo-img');
  const ESPERA_MS = 2450;
  let cerrando = false;

  const terminar = () => window.__introFin();

  /* Salida sin viaje: un fundido corto. Se usa al saltar la intro o si el destino ya no es fiable. */
  const salir = () => {
    if (cerrando) return;
    cerrando = true;
    root.classList.add('intro-lista', 'intro-saliendo');
    setTimeout(terminar, 320);
  };
  window.__introSaltar = salir;

  const acoplar = () => {
    if (cerrando || root.classList.contains('intro-fin')) return;
    const desde = introLogo.getBoundingClientRect();
    const hasta = destino ? destino.getBoundingClientRect() : null;
    if (!hasta || !hasta.width || !desde.width || window.scrollY > 0 || header.classList.contains('fijo')) {
      salir();
      return;
    }
    cerrando = true;
    const dx = (hasta.left + hasta.width / 2) - (desde.left + desde.width / 2);
    const dy = (hasta.top + hasta.height / 2) - (desde.top + desde.height / 2);
    introLogo.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${(hasta.width / desde.width).toFixed(4)})`;
    root.classList.add('intro-lista', 'intro-acoplar');
    introLogo.addEventListener('transitionend', (e) => {
      if (e.target === introLogo && e.propertyName === 'transform') terminar();
    });
    setTimeout(terminar, 900);
  };

  /* El reloj es el de la propia animación: empieza cuando la hoja de estilos ya se aplicó,
     así una conexión lenta no acorta la intro. */
  const programar = () => {
    const libro = introLogo.querySelector('.intro-libro');
    const animacion = libro && libro.getAnimations ? libro.getAnimations()[0] : null;
    let transcurrido = 0;
    if (animacion && typeof animacion.currentTime === 'number') transcurrido = animacion.currentTime;
    else if (window.__introT0) transcurrido = performance.now() - window.__introT0;
    setTimeout(acoplar, Math.max(0, ESPERA_MS - transcurrido));
  };
  /* Si la página se cargó sin estar a la vista, el <head> avisa cuando la intro arranca. */
  if (root.classList.contains('intro-espera')) document.addEventListener('intro:inicio', programar, { once: true });
  else programar();
  /* Un cambio de tamaño no corta la intro: en celulares (y en el modo móvil de las herramientas
     de desarrollo) el navegador redimensiona la ventana apenas carga. El destino se mide recién
     al acoplar; solo si el tamaño cambia en pleno viaje se termina en el acto. */
  window.addEventListener('resize', () => {
    if (root.classList.contains('intro-acoplar')) terminar();
  });
}

window.addEventListener('scroll', pedirCuadro, { passive: true });
window.addEventListener('resize', pedirCuadro);
alDesplazar();
