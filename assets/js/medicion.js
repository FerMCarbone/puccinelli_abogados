/* Medición con Google Analytics 4 y aviso de cookies.

   Nada de Google se carga hasta que la persona acepta: ni Analytics ni el mapa.
   La elección se guarda en el navegador y se vuelve a pedir a los 12 meses.
   No se envía a Google ningún dato del formulario de consulta. */

(function () {
  'use strict';

  /* ID de medición de la propiedad de GA4 (formato G-XXXXXXXXXX).
     Mientras esté vacío no se carga Analytics y los eventos no se envían. */
  const ID_MEDICION = 'G-HDB5ES9KJH';

  const CLAVE = 'pa-cookies';
  const VIGENCIA_MS = 365 * 24 * 60 * 60 * 1000;
  let analiticaActiva = false;
  let scriptCargado = false;

  /* ---------- Elección guardada ---------- */

  function leerEleccion() {
    try {
      const dato = JSON.parse(localStorage.getItem(CLAVE));
      if (!dato || !dato.estado || Date.now() - dato.fecha > VIGENCIA_MS) return null;
      return dato.estado;
    } catch (err) {
      return null;
    }
  }

  function guardarEleccion(estado) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ estado, fecha: Date.now() }));
    } catch (err) {
      /* Sin almacenamiento disponible, el aviso vuelve a mostrarse en la próxima visita. */
    }
  }

  /* ---------- Google Analytics ---------- */

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function activarAnalitica() {
    if (analiticaActiva || !ID_MEDICION) return;
    analiticaActiva = true;
    window['ga-disable-' + ID_MEDICION] = false;

    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    if (scriptCargado) return;
    scriptCargado = true;
    gtag('js', new Date());
    gtag('config', ID_MEDICION);

    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID_MEDICION);
    document.head.appendChild(s);
  }

  function desactivarAnalitica() {
    if (ID_MEDICION) window['ga-disable-' + ID_MEDICION] = true;
    analiticaActiva = false;
    /* Borra las cookies de Analytics que hayan quedado de una aceptación anterior. */
    const dominio = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach((c) => {
      const nombre = c.split('=')[0].trim();
      if (nombre === '_ga' || nombre.indexOf('_ga_') === 0) {
        ['', '; domain=' + dominio, '; domain=.' + dominio].forEach((d) => {
          document.cookie = nombre + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  /* Mientras el aviso está sin responder, los eventos esperan: se envían si la persona
     acepta y se descartan si rechaza. */
  let pendientes = [];
  let eleccionPendiente = false;

  function medir(evento, datos) {
    if (!ID_MEDICION) return;
    if (analiticaActiva) {
      gtag('event', evento, datos || {});
    } else if (eleccionPendiente && pendientes.length < 60) {
      pendientes.push([evento, datos || {}]);
    }
  }

  /* ---------- Mapa de Google ---------- */

  function cargarMapa() {
    const marco = document.getElementById('mapa');
    if (!marco || marco.querySelector('iframe')) return;
    const iframe = document.createElement('iframe');
    iframe.title = marco.dataset.titulo || 'Mapa';
    iframe.loading = 'lazy';
    iframe.src = marco.dataset.src;
    marco.textContent = '';
    marco.appendChild(iframe);
    marco.classList.add('cargado');
  }

  /* ---------- Aviso ---------- */

  let aviso = null;

  function cerrarAviso() {
    if (!aviso) return;
    aviso.remove();
    aviso = null;
    document.documentElement.classList.remove('con-aviso');
  }

  function aplicar(estado) {
    eleccionPendiente = false;
    if (estado === 'aceptado') {
      activarAnalitica();
      pendientes.forEach((p) => medir(p[0], p[1]));
      cargarMapa();
    } else {
      desactivarAnalitica();
    }
    pendientes = [];
  }

  function elegir(estado) {
    guardarEleccion(estado);
    aplicar(estado);
    cerrarAviso();
  }

  function mostrarAviso(enfocar) {
    if (aviso) {
      if (enfocar) aviso.querySelector('button').focus();
      return;
    }
    aviso = document.createElement('section');
    aviso.className = 'aviso-cookies';
    aviso.setAttribute('aria-label', 'Aviso de cookies');
    aviso.innerHTML =
      '<div class="aviso-cookies-texto">' +
      '<h2>Cookies de Google</h2>' +
      '<p>Las usamos para ' + (ID_MEDICION ? 'medir cómo se usa el sitio y para mostrar el mapa' : 'mostrar el mapa de la sección Contacto') + '. Solo se activan si usted acepta. ' +
      '<a href="privacidad.html">Política de privacidad y cookies</a></p>' +
      '</div>' +
      '<div class="aviso-cookies-botones">' +
      '<button type="button" class="btn btn-accent" data-cookies="aceptado">Aceptar cookies</button>' +
      '<button type="button" class="btn btn-borde" data-cookies="rechazado">Rechazar cookies</button>' +
      '</div>';
    aviso.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-cookies]');
      if (boton) elegir(boton.dataset.cookies);
    });
    document.body.appendChild(aviso);
    document.documentElement.classList.add('con-aviso');
    if (enfocar) aviso.querySelector('button').focus();
  }

  /* ---------- Eventos ---------- */

  function ubicacion(el) {
    if (el.closest('.wa-flotante')) return 'flotante';
    if (el.closest('.aviso-cookies')) return 'aviso';
    if (el.closest('.site-header')) return 'encabezado';
    if (el.closest('.site-footer')) return 'pie';
    if (el.closest('.form-error')) return 'error-formulario';
    const fila = el.closest('.area-fila');
    if (fila) return fila.id;
    const seccion = el.closest('[data-seccion]');
    if (seccion) return seccion.dataset.seccion;
    return 'pagina';
  }

  document.addEventListener('click', (e) => {
    const preferencias = e.target.closest('[data-abrir-cookies]');
    if (preferencias) {
      e.preventDefault();
      mostrarAviso(true);
      return;
    }

    if (e.target.closest('#mapaCargar')) {
      cargarMapa();
      medir('ver_mapa', { ubicacion: 'contacto' });
      return;
    }

    const pregunta = e.target.closest('.faq-question');
    if (pregunta && pregunta.getAttribute('aria-expanded') === 'true') {
      medir('pregunta_abierta', { pregunta: pregunta.textContent.trim().slice(0, 90) });
      return;
    }

    const enlace = e.target.closest('a[href]');
    if (!enlace) return;
    const href = enlace.getAttribute('href');
    const donde = ubicacion(enlace);

    if (enlace.closest('#mapa')) medir('abrir_google_maps', { ubicacion: 'contacto' });
    else if (href.indexOf('https://wa.me') === 0) medir('contacto_whatsapp', { ubicacion: donde });
    else if (href.indexOf('tel:') === 0) medir('contacto_telefono', { ubicacion: donde });
    else if (href.indexOf('mailto:') === 0) medir('contacto_email', { ubicacion: donde });
    else if (href.indexOf('google.com/maps/search') !== -1) medir('ver_resenas_google', { ubicacion: donde });
    else if (/areas\.html#area-/.test(href)) medir('select_content', { content_type: 'area', content_id: href.split('#')[1], ubicacion: donde });
  });

  /* Formulario: se mide que se empezó, que se envió o que falló. Nunca su contenido. */
  const formulario = document.getElementById('contactForm');
  if (formulario) {
    let empezado = false;
    formulario.addEventListener('focusin', () => {
      if (empezado) return;
      empezado = true;
      medir('formulario_inicio');
    });
  }
  /* Texto ampliado del estudio en la portada: se mide cuándo alguien lo abre. */
  const infoEstudio = document.getElementById('infoEstudio');
  if (infoEstudio) {
    infoEstudio.addEventListener('toggle', () => {
      if (infoEstudio.open) medir('leer_mas_estudio', { ubicacion: 'info-estudio' });
    });
  }

  document.addEventListener('consulta:enviada', () => medir('generate_lead', { medio: 'formulario' }));
  document.addEventListener('consulta:error', () => medir('formulario_error'));

  /* Secciones vistas: cada una se registra una vez, cuando cruza el centro de la pantalla. */
  function observarSecciones() {
    const secciones = [...document.querySelectorAll('[data-seccion]')];
    if (!secciones.length || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        medir('ver_seccion', {
          seccion: entry.target.dataset.seccion,
          orden: secciones.indexOf(entry.target) + 1,
        });
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    secciones.forEach((s) => observer.observe(s));
  }

  /* ---------- Arranque ---------- */

  const eleccion = leerEleccion();
  if (eleccion) {
    aplicar(eleccion);
  } else {
    eleccionPendiente = true;
    /* Si la portada está mostrando la intro del logo, el aviso espera a que termine. */
    const clases = document.documentElement.classList;
    if (clases.contains('intro') && !clases.contains('intro-fin')) {
      document.addEventListener('intro:fin', () => mostrarAviso(false), { once: true });
    } else {
      mostrarAviso(false);
    }
  }
  observarSecciones();
})();
