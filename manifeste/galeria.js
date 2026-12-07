(function () {
  var gal = document.querySelector('.galeria');
  var track = gal && gal.querySelector('.galeria-track');
  if (!gal || !track) return;

  var PX_POR_SEG_CELULAR = 80;
  var PX_POR_SEG_DESKTOP = 60;
  var VOLTA_APOS_TOQUE_MS = 2500;
  var reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var temHover = window.matchMedia('(hover: hover)').matches;

  // No celular: rolagem livre com o dedo, sem giro automático
  if (!temHover) { gal.classList.add('galeria-livre'); return; }

  gal.classList.add('js-galeria');

  var pos = 0, ultimo = 0, parado = false, timer = null;
  function metade() { return track.scrollWidth / 2; }
  function velocidade() { return window.innerWidth <= 760 ? PX_POR_SEG_CELULAR : PX_POR_SEG_DESKTOP; }

  function dar_volta() {
    var m = metade();
    if (gal.scrollLeft >= m) gal.scrollLeft -= m;
    else if (gal.scrollLeft <= 0) gal.scrollLeft += m;
  }

  function quadro(t) {
    if (!ultimo) ultimo = t;
    var dt = Math.min((t - ultimo) / 1000, 0.1);
    ultimo = t;
    if (!parado) {
      pos += velocidade() * dt;
      var m = metade();
      if (pos >= m) pos -= m;
      gal.scrollLeft = pos;
    }
    requestAnimationFrame(quadro);
  }

  function pausar() { parado = true; clearTimeout(timer); }
  function retomar(espera) {
    clearTimeout(timer);
    timer = setTimeout(function () { pos = gal.scrollLeft; parado = false; }, espera);
  }

  gal.addEventListener('touchstart', pausar, { passive: true });
  gal.addEventListener('touchend', function () { retomar(VOLTA_APOS_TOQUE_MS); }, { passive: true });
  gal.addEventListener('scroll', function () { if (parado) dar_volta(); }, { passive: true });
  if (temHover) {
    gal.addEventListener('mouseenter', pausar);
    gal.addEventListener('mouseleave', function () { retomar(0); });
  }

  if (!reduzido) requestAnimationFrame(quadro);
})();
