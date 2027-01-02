# Voyager

App para organizar viajes. Cada viaje tiene:

- **Plan** por días, con lugares que se abren en Google Maps y la ruta del día.
- **Reservas** con su código a mano.
- **Gastos** con presupuesto, categorías y cuentas entre viajeros.
- **Maleta** con una lista sugerida, y **notas**.

También se puede compartir un viaje con un enlace, pasarlo al calendario,
imprimirlo, instalar la app en el móvil y usarla sin conexión.

Los viajes se guardan solo en el navegador donde se crean (`localStorage`). No
hay cuentas ni servidor: para llevarlos a otro dispositivo hay que usar el enlace
o la copia de seguridad. El enlace lleva el viaje dentro, después de `#`, y esa
parte no se envía al servidor.

## Usarla en tu ordenador

Necesitas [Node.js](https://nodejs.org) 22.18 o posterior.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Comprobaciones

```bash
npm test
npm run lint
npm run build
```

## Dónde está cada cosa

- `src/lib/trips.ts`: datos y reglas de los viajes. `readTrip` valida lo guardado
  y abre también los viajes de la primera versión.
- `src/lib/store.ts`: guardado en el navegador.
- `src/lib/split.ts`, `share.ts`, `calendar.ts`, `packing.ts`: cuentas, enlaces,
  calendario y maleta.
- `src/components/`: pantallas. Los carteles están en `scene.tsx`.
- `public/sw.js`: uso sin conexión.
