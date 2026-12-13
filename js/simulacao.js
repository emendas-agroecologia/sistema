/* Emendas Agroecologia — página de simulação (simulacao.html, 13/12/2026, pedido do Diretor-Geral: "faça também uma página de simulação",
   no modelo da do Mulheres & Quintais). É o primeiro arquivo da página e roda antes de tudo:
   1. Sem banco: EA_CONFIG vazio, então o sistema abre no modo demonstração (js/api-demo.js), com dados de exemplo, sem falar com o servidor.
   2. Relógio da página no dia escolhido (?data=AAAA-MM-DD, entre o começo dos planos e o fim da prorrogação; sem data, hoje), com a hora
      de agora: a demonstração monta os registros até esse dia, e prazos, metas e "previsto até hoje" aparecem como estariam nele.
   3. Armazenamento separado do sistema real: as chaves ganham o prefixo "ea-sim:" (e os dados de exemplo, também o dia), então a
      simulação não mexe na sessão, na fila nem na aparência de quem usa o sistema de verdade no mesmo navegador.
   4. A faixa no alto diz que é simulação, troca o dia e leva de volta ao sistema. */
window.EA_CONFIG = { supabaseUrl: '', supabaseKey: '', vapidPublica: '', simulacao: true };
(function () {
  const Real = Date;
  const INICIO = '2026-01-01',
    FIM = '2027-12-31';
  const dois = n => String(n).padStart(2, '0');
  const h = new Real();
  let dia = `${h.getFullYear()}-${dois(h.getMonth() + 1)}-${dois(h.getDate())}`;
  try {
    const q = new URLSearchParams(window.location.search).get('data');
    if (/^\d{4}-\d{2}-\d{2}$/.test(q || '') && !isNaN(new Real(q + 'T12:00:00').getTime())) dia = q;
  } catch (e) {
    /* sem endereço: hoje */
  }
  if (dia < INICIO) dia = INICIO;
  if (dia > FIM) dia = FIM;
  window.EA_CONFIG.simDia = dia;

  /* 2. o relógio: o dia da simulação com a hora de agora */
  const agora = new Real();
  const desloc =
    new Real(`${dia}T${dois(agora.getHours())}:${dois(agora.getMinutes())}:${dois(agora.getSeconds())}`).getTime() - Real.now();
  function Simulada(...a) {
    if (!(this instanceof Simulada)) return new Real(Real.now() + desloc).toString(); /* Date() sem new devolve texto */
    return a.length ? new Real(...a) : new Real(Real.now() + desloc);
  }
  Simulada.prototype = Real.prototype;
  Simulada.now = () => Real.now() + desloc;
  Simulada.parse = Real.parse;
  Simulada.UTC = Real.UTC;
  window.Date = Simulada;

  /* 3. o armazenamento: um Proxy, para que Object.keys(localStorage) também liste só as chaves da simulação (a fila procura as suas assim) */
  try {
    const real = window.localStorage,
      P = 'ea-sim:',
      PD = `ea-sim:${dia}:`;
    const chave = k => (/^ea-demo/.test(String(k)) ? PD : P) + k;
    const minhas = () => {
      const out = [];
      for (let i = 0; i < real.length; i++) {
        const k = real.key(i);
        if (k.indexOf(PD) === 0) out.push(k.slice(PD.length));
        else if (k.indexOf(P) === 0 && !/^ea-sim:\d{4}-\d{2}-\d{2}:/.test(k)) out.push(k.slice(P.length));
      }
      return out;
    };
    const metodos = {
      getItem: k => real.getItem(chave(k)),
      setItem: (k, v) => real.setItem(chave(k), String(v)),
      removeItem: k => real.removeItem(chave(k)),
      clear: () => minhas().forEach(k => real.removeItem(chave(k))),
      key: i => minhas()[i] ?? null
    };
    const loja = new Proxy(
      {},
      {
        get: (_, k) =>
          k === 'length'
            ? minhas().length
            : k in metodos
              ? metodos[k]
              : typeof k === 'string'
                ? (real.getItem(chave(k)) ?? undefined)
                : undefined,
        set: (_, k, v) => (real.setItem(chave(k), String(v)), true),
        deleteProperty: (_, k) => (real.removeItem(chave(k)), true),
        has: (_, k) => k in metodos || real.getItem(chave(k)) !== null,
        ownKeys: () => minhas(),
        getOwnPropertyDescriptor: (_, k) =>
          real.getItem(chave(k)) !== null
            ? { value: real.getItem(chave(k)), enumerable: true, configurable: true, writable: true }
            : undefined
      }
    );
    Object.defineProperty(window, 'localStorage', { value: loja, configurable: true });
  } catch (e) {
    /* sem armazenamento: o sistema segue só na memória */
  }

  /* 4. a faixa da simulação, no alto da página */
  const br = d => d.split('-').reverse().join('/');
  function faixa() {
    if (document.getElementById('sim-faixa')) return;
    const f = document.createElement('div');
    f.id = 'sim-faixa';
    f.className = 'sim-faixa';
    f.setAttribute('role', 'region');
    f.setAttribute('aria-label', 'Simulação');
    f.innerHTML =
      '<div class="sim-in"><p><b>Simulação</b> · o sistema em <span id="sim-dia"></span>, com dados de exemplo. Nada aqui vai para o banco.</p>' +
      `<form id="sim-form"><label for="sim-data">Ver em</label><input type="date" id="sim-data" min="${INICIO}" max="${FIM}"><button type="submit" class="b">Ver</button></form>` +
      '<a href="./">Sair da simulação</a></div>';
    f.querySelector('#sim-dia').textContent = br(dia);
    f.querySelector('#sim-data').value = dia;
    f.querySelector('#sim-form').addEventListener('submit', ev => {
      ev.preventDefault();
      const v = f.querySelector('#sim-data').value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) window.location.search = '?data=' + v;
    });
    const ba = document.querySelector('.barra-acess');
    if (ba) ba.after(f);
    else document.body.prepend(f);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', faixa);
  else faixa();
})();
