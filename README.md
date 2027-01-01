# Voyager

App para organizar viajes: fechas, plan por días y presupuesto.

Los viajes se guardan solo en el navegador donde se crean (`localStorage`). No
hay cuentas ni servidor, así que no se comparten entre dispositivos.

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

- `src/lib/trips.ts`: reglas de los viajes (fechas, importes, totales).
- `src/lib/store.ts`: guardado en el navegador.
- `src/components/`: pantallas y formularios.
