// Arranque: registra las vistas y enciende el enrutador.
import { registrar, iniciar, irA } from './router.js';
import { iniciarMenu } from './nav.js';
import { leerPerfil } from './store.js';
import { montarPerfil } from './profile.js';
import { montarMazo } from './deck.js';
import { montarResultados } from './results.js';
import { montarComparar } from './compare.js';
import { montarChecklist } from './checklist.js';
import { montarCalendario } from './calendar.js';
import { montarPresupuesto } from './budget.js';
import { montarBecas } from './becas.js';
import { montarBrechas } from './brechas.js';
import { montarInicio } from './home.js';
import { revisarEnlace } from './enlace.js';

/** Las vistas que dependen del perfil mandan al formulario si aún no existe. */
function conPerfil(montar) {
  return (contenedor) => {
    if (!leerPerfil()) return irA('perfil');
    return montar(contenedor);
  };
}

registrar('perfil', montarPerfil);
registrar('inicio', conPerfil(montarInicio));
registrar('mazo', conPerfil(montarMazo));
registrar('resultados', conPerfil(montarResultados));
registrar('comparar', conPerfil(montarComparar));
registrar('checklist', conPerfil(montarChecklist));
registrar('calendario', conPerfil(montarCalendario));
registrar('presupuesto', conPerfil(montarPresupuesto));
registrar('becas', conPerfil(montarBecas));
registrar('brechas', conPerfil(montarBrechas));
// Un enlace "#importar=…" trae datos de otro aparato: se revisa antes de mostrar nada.
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#importar=')) revisarEnlace().then(() => irA('inicio'));
});
iniciarMenu();
revisarEnlace().finally(iniciar);
