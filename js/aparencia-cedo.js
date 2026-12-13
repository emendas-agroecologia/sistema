/* Emendas Agroecologia — aplica a aparência guardada ANTES de desenhar (sem piscar claro → escuro). Fica fora do tudo.js. */
(function () {
  try {
    const a = localStorage.getItem('ea-aparencia'),
      c = localStorage.getItem('ea-contraste'),
      r = document.documentElement;
    if (a === 'escuro') r.setAttribute('data-theme', 'dark');
    else if (a === 'claro') r.setAttribute('data-theme', 'light');
    else if (a === 'sol') r.setAttribute('data-modo', 'sol');
    if (c === 'alto') r.setAttribute('data-contraste', 'alto');
    if (localStorage.getItem('ea-sem-animacao') === '1') r.setAttribute('data-sem-movimento', '');
  } catch (e) {}
})();
