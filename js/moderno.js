// Entrada suave dos blocos ao rolar a página. Sem IntersectionObserver, tudo aparece normalmente.
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var alvos = document.querySelectorAll('section:not(#hero) > .container > *, .oferta-card, .dep-img-wrapper, .dep-grid-item');
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visivel'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  alvos.forEach(function (el) {
    // o que já está na tela ao abrir não pisca
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('revela');
    obs.observe(el);
  });
})();
