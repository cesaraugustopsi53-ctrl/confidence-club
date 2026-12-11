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
    for (var i = 0; i < MF.lotes.length; i++) {
      if (t < Date.parse(MF.lotes[i].fim)) return { tipo: 'venda', lote: MF.lotes[i], prox: MF.lotes[i + 1] || null, evento: evento };
    }
    if (t < fim) return { tipo: 'aovivo', evento: evento };
    return { tipo: 'encerrado', evento: evento };
  }

  function precoHTML(l) {
    // Só o parcelado em destaque; o à vista vem embaixo, discreto
    return l.parc
      ? '<strong>' + l.parc + '</strong> <span class="avista">ou ' + l.vista + ' à vista</span>'
      : '<strong>Pagamento único de ' + l.vista.replace('R$ ', 'R$') + ' no ' + l.n + 'º lote.</strong> <span class="avista">Ao vivo, quinta, 17/12, às 19h.</span>';
  }

  // Textos que dependem só do lote (rodam uma vez e de novo na virada)
  function aplicarLote(f) {
    var cards = document.querySelectorAll('.lote[data-lote]');
    var nAtual = f.tipo === 'venda' ? f.lote.n : MF.lotes.length + 1;
    cards.forEach(function (c) {
      var n = Number(c.getAttribute('data-lote'));
      var l = MF.lotes[n - 1];
      var st = c.querySelector('.lote-status');
      c.classList.remove('is-atual', 'is-encerrado');
      if (n < nAtual) { c.classList.add('is-encerrado'); st.textContent = 'Encerrado'; }
      else if (n === nAtual) {
        c.classList.add('is-atual');
        st.textContent = n === MF.lotes.length ? 'Último lote · disponível agora' : 'Disponível até ' + l.fim.slice(8, 10) + '/' + l.fim.slice(5, 7);
      } else st.textContent = 'Abre ' + l.abre;
    });

    var titulo = document.querySelector('[data-titulo-ingressos]');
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
      linhas.forEach(function (p) { p.textContent = f.tipo === 'aovivo' ? 'O evento está acontecendo agora.' : 'O Manifeste 2027 já aconteceu.'; });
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

    if (f.tipo === 'encerrado') { barra.hidden = true; return; }
    if (f.tipo === 'aovivo') { msg.textContent = 'Ao vivo agora'; timer.textContent = ''; return; }

    if (faltam === 0) { msg.textContent = 'É hoje, às 19h. Ainda dá tempo · começa em'; timer.textContent = relogio(f.evento - t); return; }
    if (faltam === 1) { msg.textContent = 'É amanhã, às 19h'; timer.textContent = ''; return; }
    if (f.prox) {
      msg.textContent = f.lote.n + 'º lote por ' + f.lote.vista.replace('R$ ', 'R$') + ' até ' + f.lote.fim.slice(8, 10) + '/' + f.lote.fim.slice(5, 7) + '. Depois sobe pra ' + f.prox.vista.replace('R$ ', 'R$') + '.';
      timer.textContent = relogio(Date.parse(f.lote.fim) - t);
      return;
    }
    msg.textContent = 'Faltam ' + faltam + ' dias · último lote';
    timer.textContent = '';
  }

  tick();
  setInterval(tick, 1000);
})();
