# Voyager

App para organizar viajes. Cada viaje tiene:

- **Buscar** vuelos, hoteles, restaurantes, qué ver y coches, y guardar lo elegido
  en el viaje. Se reserva y se paga en la web de cada proveedor.
- **Plan** por días, con mapa, lugares que se abren en Google Maps y la ruta del día.
- **Reservas** con su código a mano.
- **Gastos** con presupuesto, categorías y cuentas entre viajeros.
- **Maleta** con una lista sugerida, y **notas**.

También se puede compartir un viaje con un enlace, pasarlo al calendario,
imprimirlo, instalar la app en el móvil y usarla sin conexión.

Los viajes se guardan solo en el navegador donde se crean (`localStorage`). No
hay cuentas: para llevarlos a otro dispositivo hay que usar el enlace
o la copia de seguridad. El enlace lleva el viaje dentro, después de `#`, y esa
parte no se envía al servidor.

## Búsqueda

- Hoteles, restaurantes y qué ver salen de OpenStreetMap, sin cuentas ni claves. El
  navegador pregunta directamente a Nominatim (zona), a un servidor de Overpass
  (lugares) y a Wikipedia y Wikidata (fotos y descripciones). Son servicios
  compartidos y gratuitos, sin garantía: solo se usan cuando alguien busca.
- Vuelos, coches y precios se abren en Google, Skyscanner, Kayak, Booking o Airbnb
  con la búsqueda ya rellena.
- **Precios en vivo** (opcional): con una cuenta de [SerpApi](https://serpapi.com),
  añade en Vercel las variables `SERPAPI_KEY` y `VOYAGER_CLAVE` (una clave de acceso
  inventada, de 12 caracteres o más) y vuelve a desplegar. Quien escriba esa clave en
  Buscar verá precios y opiniones dentro de la app. El repositorio es público: no
  guardes aquí los valores.

Aeropuertos: [OurAirports](https://ourairports.com/data/), dominio público.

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
- `src/lib/places.ts`, `airports.ts`, `providers.ts`: búsqueda de lugares y
  aeropuertos, y enlaces a los proveedores.
- `src/lib/live.ts` y `src/app/api/buscar/`: precios en vivo.
- `scripts/airports.py`: crea la lista de aeropuertos.
- `src/components/`: pantallas. Los carteles están en `scene.tsx`.
- `public/sw.js`: uso sin conexión.
