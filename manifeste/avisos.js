// Avisos de urgência que aparecem no canto de baixo.
// Só mostram fatos tirados de window.MF (data do evento, lote atual, preço do próximo lote),
// então nunca dizem nada que não seja verdade.
(function () {
  'use strict';
  var MF = window.MF;
  if (!MF || !document.body) return;

  var TZ = 'America/Sao_Paulo';
  var DIA = 24 * 60 * 60 * 1000;
  var PRIMEIRO_EM = 6000, MOSTRA_POR = 6000, INTERVALO = 14000;

  function agora() {
    var m = /[?&]agora=([^&]+)/.exec(location.search);
    if (m) {
      var t = Date.parse(decodeURIComponent(m[1]) + (/[zZ]|[+-]\d\d:\d\d$/.test(m[1]) ? '' : '-03:00'));
      if (!isNaN(t)) return t + (Date.now() - inicio);
    }
    return Date.now();
  }
  var inicio = Date.now();

  function fmt(t, op) { return new Intl.DateTimeFormat('pt-BR', Object.assign({ timeZone: TZ }, op)).format(new Date(t)); }
  function diaSemana(t) { return fmt(t, { weekday: 'long' }).replace('-feira', ''); }
  function ddmm(t) { return fmt(t, { day: '2-digit', month: '2-digit' }); }
  function diaBR(t) { return fmt(t, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join(''); }
  function diasAte(t, alvo) {
    var a = diaBR(t), b = diaBR(alvo);
    var u = function (s) { return Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)); };
    return Math.round((u(b) - u(a)) / DIA);
  }

  function mensagens(t) {
    var evento = Date.parse(MF.evento);
    if (t >= evento) return [];
    var lote = null, prox = null;
    for (var i = 0; i < MF.lotes.length; i++) {
      if (t < Date.parse(MF.lotes[i].fim)) { lote = MF.lotes[i]; prox = MF.lotes[i + 1] || null; break; }
    }
    var dataEvento = diaSemana(evento) + ', ' + ddmm(evento) + ', às 19h';
    var faltam = diasAte(t, evento);
    var lista = [{ ico: '📅', txt: '<strong>Ao vivo ' + dataEvento + '</strong><br>Online: você assiste de casa, pelo celular.' }];
    if (lote && prox) {
      var fim = Date.parse(lote.fim);
      var quando = diasAte(t, fim) === 0 ? 'hoje' : diaSemana(fim) + ', ' + ddmm(fim);
      lista.unshift({ ico: '🔥', txt: '<strong>' + lote.n + 'º lote: ' + lote.vista + '</strong> só até ' + quando + ', às 23h59.' });
      lista.push({ ico: '📈', txt: 'Depois o ingresso sobe para <strong>' + prox.vista + '</strong>.' });
    } else if (lote) {
      lista.unshift({ ico: '⚠️', txt: '<strong>Último lote.</strong> As vendas fecham quando o evento começar.' });
    }
    lista.push({ ico: '🎁', txt: '<strong>+ 2 bônus:</strong> desafio de 21 dias e O Poder do Subconsciente.' });
    if (faltam > 1) lista.push({ ico: '⏳', txt: 'Faltam <strong>' + faltam + ' dias</strong> para o Manifeste 2027.' });
    else if (faltam === 1) lista.push({ ico: '⏳', txt: '<strong>É amanhã</strong>, às 19h.' });
    else lista.push({ ico: '⏳', txt: '<strong>É hoje</strong>, às 19h. Ainda dá tempo.' });
    return lista;
  }

  var caixa = document.createElement('div');
  caixa.className = 'aviso';
  caixa.setAttribute('role', 'status');
  caixa.innerHTML = '<span class="aviso-ico" aria-hidden="true"></span><p class="aviso-txt"></p><button class="aviso-x" type="button" aria-label="Fechar avisos">×</button>';
  document.body.appendChild(caixa);

  var fechado = false, i = 0, timer = null;
  caixa.querySelector('.aviso-x').addEventListener('click', function () {
    fechado = true; caixa.classList.remove('is-on'); clearTimeout(timer);
  });

  function mostrar() {
    if (fechado) return;
    var lista = mensagens(agora());
    if (!lista.length) return;
    var m = lista[i % lista.length]; i++;
    caixa.querySelector('.aviso-ico').textContent = m.ico;
    caixa.querySelector('.aviso-txt').innerHTML = m.txt;
    caixa.classList.add('is-on');
    timer = setTimeout(function () {
      caixa.classList.remove('is-on');
      timer = setTimeout(mostrar, INTERVALO - MOSTRA_POR);
    }, MOSTRA_POR);
  }
  timer = setTimeout(mostrar, PRIMEIRO_EM);
})();
