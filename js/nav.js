// Menú "Planear" de la cabecera: se cierra al elegir, con Escape o al tocar fuera.

export function iniciarMenu() {
  const menu = document.querySelector('.cabecera__menu');
  if (!menu) return;
  const cerrar = () => { menu.open = false; };
  window.addEventListener('hashchange', cerrar);
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) cerrar(); });
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    cerrar();
    menu.querySelector('summary').focus();
  });
}
