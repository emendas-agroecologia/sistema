/* Emendas Agroecologia — aplica a aparência guardada ANTES de desenhar (sem piscar claro → escuro). Fica fora do tudo.js. */
(function () {
  try {
    const a = localStorage.getItem('ea-aparencia'),
      c = localStorage.getItem('ea-contraste'),
      r = document.documentElement;
    /* o mesmo que aplicarAparencia (js/app/inicio.mjs): alto contraste por cima do modo sol, modo sol por cima do tema */
    const sol = (localStorage.getItem('ea-sol') === '1' || a === 'sol') && c !== 'alto';
    if (sol) {
      r.setAttribute('data-theme', 'light');
      r.setAttribute('data-modo', 'sol');
    } else if (a === 'escuro') r.setAttribute('data-theme', 'dark');
    else if (a === 'claro') r.setAttribute('data-theme', 'light');
    if (c === 'alto') r.setAttribute('data-contraste', 'alto');
    if (localStorage.getItem('ea-sem-animacao') === '1') r.setAttribute('data-sem-movimento', '');
  } catch (e) {}
})();
