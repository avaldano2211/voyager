import type { SceneName } from "./trips";

const ALWAYS = [
  "Documento de identidad o pasaporte",
  "Tarjetas y algo de efectivo",
  "Cargador del móvil",
  "Medicinas habituales",
  "Cepillo y pasta de dientes",
  "Pijama",
  "Calzado cómodo",
];
const BY_SCENE: Record<SceneName, string[]> = {
  playa: ["Bañador", "Protector solar", "Toalla de playa", "Gafas de sol", "Chanclas"],
  ciudad: ["Mochila pequeña", "Paraguas plegable", "Batería externa"],
  montana: ["Botas de montaña", "Chubasquero", "Cantimplora", "Botiquín", "Linterna"],
  desierto: ["Sombrero", "Protector solar", "Cantimplora", "Pañuelo", "Ropa de abrigo para la noche"],
  nieve: ["Abrigo", "Guantes", "Gorro", "Ropa térmica", "Crema de labios", "Botas impermeables"],
  carretera: ["Permiso de conducir", "Cargador de coche", "Agua y algo de comer", "Gafas de sol"],
};

/** A starting list for a trip. More than a week assumes doing laundry. */
export function suggestPacking(scene: SceneName, days: number): string[] {
  const sets = Math.min(days, 7);
  return [
    ...ALWAYS,
    `Ropa interior (${sets})`,
    `Camisetas (${sets})`,
    `Pantalones (${Math.max(1, Math.ceil(sets / 3))})`,
    ...BY_SCENE[scene],
  ];
}
