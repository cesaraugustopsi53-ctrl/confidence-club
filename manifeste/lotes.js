(function () {
  'use strict';
  var MF = window.MF;
  if (!MF) return;

  var TZ = 'America/Sao_Paulo';
  var MIN = 60 * 1000, HORA = 60 * MIN, DIA = 24 * HORA;

  function agora() {
    var m = /[?&]agora=([^&]+)/.exec(location.search);
    if (m) {
      var t = Date.parse(decodeURIComponent(m[1]) + (/[zZ]|[+-]\d\d:\d\d$/.test(m[1]) ? '' : '-03:00'));
      if (!isNaN(t)) return t + (Date.now() - inicio);
    }
    return Date.now();
  }
  var inicio = Date.now();

  // Dia do calendário em Brasília, como número comparável (AAAAMMDD)
  function diaBR(t) {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
    return Number(p.replace(/-/g, ''));
  }
  function diasAte(t, alvo) {
    var a = diaBR(t), b = diaBR(alvo);
    var da = Date.UTC(Math.floor(a / 10000), Math.floor(a / 100) % 100 - 1, a % 100);
    var db = Date.UTC(Math.floor(b / 10000), Math.floor(b / 100) % 100 - 1, b % 100);
    return Math.round((db - da) / DIA);
  }

  function relogio(ms) {
    if (ms < 0) ms = 0;
    var d = Math.floor(ms / DIA), h = Math.floor(ms % DIA / HORA), m = Math.floor(ms % HORA / MIN), s = Math.floor(ms % MIN / 1000);
    var dois = function (n) { return (n < 10 ? '0' : '') + n; };
    return (d > 0 ? d + 'd ' : '') + dois(h) + 'h ' + dois(m) + 'min ' + dois(s) + 's';
  }

  function fase(t) {
    var evento = Date.parse(MF.evento), fim = Date.parse(MF.eventoFim);
    if (MF.vendasEncerradas) return { tipo: t < fim ? 'aovivo' : 'encerrado', evento: evento };
    for (var i = 0; i < MF.lotes.length; i++) {
      if (t < Date.parse(MF.lotes[i].fim)) return { tipo: 'venda', lote: MF.lotes[i], prox: MF.lotes[i + 1] || null, evento: evento };
    }
    if (t < fim) return { tipo: 'aovivo', evento: evento };
    return { tipo: 'encerrado', evento: evento };
  }

  // Embaixo do botão: só o preço do lote atual (pedido do César, 11/12)
  function precoHTML(l) {
    return '<strong>' + l.vista.replace(/^R\$\s*/, 'R$').replace(/,00$/, '') + '</strong>';
  }

  var CHECKOUT = MF.checkout;

  function ddmm(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  function precoCard(l) { return '<small>R$</small>' + l.vista.replace(/^R\$\s*/, ''); }

  // Troca o botão/selo do card sem deixar link em lote que não está à venda
  function acao(card, tipo) {
    var velho = card.querySelector('.btn, .lote-selo');
    var novo;
    if (tipo === 'comprar') {
      if (velho && velho.tagName === 'A') return;
      novo = document.createElement('a');
      novo.className = 'btn'; novo.href = CHECKOUT; novo.setAttribute('data-checkout', '');
      novo.textContent = 'Quero meu ingresso';
    } else {
      novo = document.createElement('span');
      novo.className = 'lote-selo';
      novo.textContent = tipo === 'esgotado' ? 'Esgotado' : 'Em breve';
    }
    if (velho) card.replaceChild(novo, velho); else card.appendChild(novo);
  }

  // Textos que dependem só do lote (rodam uma vez e de novo na virada)
  function aplicarLote(f) {
    var cards = document.querySelectorAll('.lote[data-lote]');
    var nAtual = f.tipo === 'venda' ? f.lote.n : MF.lotes.length + 1;
    cards.forEach(function (c) {
      var n = Number(c.getAttribute('data-lote'));
      var l = MF.lotes[n - 1];
      if (!l) return;
      var st = c.querySelector('.lote-status');
      c.querySelector('.lote-preco').innerHTML = precoCard(l);
      // Parcelado aparece só no lote à venda, igual ao checkout (evita a surpresa na hora de pagar)
      var parc = c.querySelector('.lote-parc');
      if (n === nAtual && l.parc) {
        if (!parc) { parc = document.createElement('p'); parc.className = 'lote-parc'; c.querySelector('.lote-preco').insertAdjacentElement('afterend', parc); }
        parc.textContent = 'ou ' + l.parc + ' no cartão';
      } else if (parc) { parc.parentNode.removeChild(parc); }
      c.classList.remove('is-atual', 'is-encerrado', 'is-breve');
      if (n < nAtual) { c.classList.add('is-encerrado'); st.textContent = 'Esgotado'; acao(c, 'esgotado'); }
      else if (n === nAtual) {
        c.classList.add('is-atual');
        st.textContent = n === MF.lotes.length ? 'Último lote · disponível agora' : 'Disponível até ' + ddmm(l.fim);
        acao(c, 'comprar');
      } else { c.classList.add('is-breve'); st.textContent = 'Em breve · abre ' + l.abre; acao(c, 'breve'); }
    });

    var titulo = document.querySelector('[data-titulo-ingressos]');
    if (titulo && f.tipo !== 'venda') titulo.textContent = 'Vagas do ao vivo encerradas';
    if (titulo && f.tipo === 'venda' && !f.prox) titulo.innerHTML = 'Último lote: <em>garanta seu ingresso</em>';

    var linhas = document.querySelectorAll('[data-preco-linha]');
    var sticky = document.querySelector('[data-preco-sticky]');
    if (f.tipo === 'venda') {
      linhas.forEach(function (p) { p.innerHTML = precoHTML(f.lote); });
      if (sticky) sticky.textContent = 'Quero manifestar 2027';
      if (window.MANIFESTE_PARAMS) {
        window.MANIFESTE_PARAMS.value = f.lote.valor;
        window.MANIFESTE_PARAMS.content_name = 'Manifeste 2027 · ' + f.lote.n + 'º lote';
      }
    } else {
      linhas.forEach(function (p) { p.innerHTML = 'As vagas para o ao vivo foram encerradas. Garanta a gravação + bônus por R$47.'; });
      // Evento começou: venda encerrada, some com todos os botões de compra (inclusive a barra fixa)
      document.querySelectorAll('a[data-checkout]').forEach(function (a) { a.style.setProperty('display', 'none', 'important'); });
    }
  }

  var barra = document.querySelector('[data-urg]');
  var msg = barra && barra.querySelector('[data-urg-msg]');
  var timer = barra && barra.querySelector('[data-urg-timer]');
  var ultimoLote = null;

  function tick() {
    var t = agora();
    var f = fase(t);
    var chave = f.tipo + (f.lote ? f.lote.n : '');
    if (chave !== ultimoLote) { aplicarLote(f); ultimoLote = chave; }
    if (!barra) return;

    var faltam = diasAte(t, f.evento);
    barra.classList.toggle('is-final', f.tipo !== 'venda' || f.lote.n === MF.lotes.length || faltam <= 1);

    if (f.tipo === 'encerrado') { msg.textContent = 'Vagas do ao vivo encerradas · gravação disponível'; timer.textContent = ''; return; }
    if (f.tipo === 'aovivo') { msg.textContent = 'Vagas do ao vivo encerradas · gravação disponível'; timer.textContent = ''; return; }

    timer.textContent = '';
    msg.textContent = f.prox
      ? 'O preço sobe em ' + f.prox.abre
      : 'Últimos dias: o encontro é ' + MF.dataCurta;
  }

  tick();
  setInterval(tick, 1000);
})();
