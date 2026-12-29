import { TRADES } from "../../reglas/negocios.js";

// What the world numbers, by its name here. A new good or a new work only
// needs its name added; without one it still shows, with its number.
export const GOODS = ["Alimento", "Madera", "Oro", "Piedra", "Cueros"];
export const WORKS = [
  "Comandancia",
  "Chacra",
  "Aserradero",
  "Mina",
  "Cantera",
  "Galpón",
  "Casas",
  "Cuartel",
  "Mangrullo",
  "Mercado",
  "Vaquería",
  "Posta",
  "Herrería",
  "Hospital",
];
WORKS[20] = "Establo";
// The shops, by their trade, as servidor/src/censo.ts numbers them.
for (const [n, trade] of TRADES.entries()) if (trade) WORKS[40 + n] = trade;
export const ORDERS = {
  abrircasa: "Abrir una casa de comercio",
  aceptar: "Aceptar una oferta",
  apoyar: "Mandar ayuda a un amigo",
  desistir: "Cerrar un pedido de ayuda",
  pedir: "Pedir ayuda a un grupo",
  acopiar: "Traer de una casa de comercio",
  cambiar: "Cambiar en el mercado",
  cerrarcasa: "Cerrar una casa de comercio",
  comerciar: "Comerciar con una ciudad",
  conchabar: "Conchabar aldeanos",
  construir: "Construir",
  criar: "Elegir para qué son las crías",
  entrenar: "Entrenar",
  enviar: "Mandar carretas",
  faenar: "Faenar animales",
  feriar: "Mandar carretas a una feria",
  fundacion: "Fundar el primer pueblo",
  gobernar: "Impuesto o cierre de casas de comercio",
  lanzas: "Encargar lanzas en la herrería",
  licenciar: "Licenciar tropa",
  marchar: "Marchar",
  mejorar: "Mejorar armas, ropa o herramientas",
  milicia: "Decidir si los vecinos salen a defender",
  negocio: "Abrir, cerrar o dejar un negocio",
  nombrar: "Poner nombre",
  ofrecer: "Ofrecer en el mercado",
  parlamentar: "Parlamentar",
  partida: "Manejar la partida del caudillo",
  postura: "Elegir si dirige",
  pozos: "Cavar pozos",
  programar: "Programar un envío",
  retirar: "Retirar una oferta",
  socorrer: "Ayudar a una ciudad",
  suspender: "Cancelar un envío programado",
  tratar: "Tratar con contrabandistas",
  volver: "Cancelar un ataque",
};
