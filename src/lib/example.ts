import { addDays, type Trip } from "./trips.ts";

/** A made-up trip that starts in three weeks, to show what the app can do. */
export function exampleTrip(id: string, today: string): Trip {
  const start = addDays(today, 21);
  const day = (n: number) => addDays(start, n);
  const activity = (n: number, time: string, title: string, place = "", notes = "") => ({
    id: `a${n}${time}`,
    date: day(n),
    time,
    title,
    place,
    notes,
  });
  const expense = (
    i: number,
    concept: string,
    category: string,
    amount: number,
    paidBy: string,
    sharedBy: string[] = [],
  ) => ({ id: `e${i}`, concept, category, amount, paidBy, sharedBy });
  return {
    id,
    name: "Lisboa con amigos",
    destination: "Lisboa, Portugal",
    start,
    end: day(3),
    currency: "EUR",
    budget: 120000,
    scene: "ciudad",
    notes: "Este es un viaje de ejemplo. Cámbialo a tu gusto o bórralo.",
    travelers: [
      { id: "t1", name: "Ana" },
      { id: "t2", name: "Luis" },
      { id: "t3", name: "Marta" },
    ],
    activities: [
      activity(0, "10:30", "Llegada y dejar maletas"),
      activity(0, "13:00", "Comer en el mercado", "Time Out Market"),
      activity(0, "17:30", "Paseo y atardecer", "Miradouro da Senhora do Monte"),
      activity(1, "09:30", "Visitar la torre", "Torre de Belém"),
      activity(1, "11:30", "Monasterio", "Mosteiro dos Jerónimos"),
      activity(1, "13:00", "Pasteles de nata", "Pastéis de Belém"),
      activity(2, "10:00", "Excursión a Sintra", "Palácio da Pena", "Llevar calzado cómodo."),
      activity(3, "11:00", "Últimas compras", "Chiado"),
    ],
    bookings: [
      { id: "b1", kind: "vuelo", title: "Vuelo de ida", code: "EJEMPLO1", date: day(0), time: "08:15", notes: "" },
      { id: "b2", kind: "hotel", title: "Apartamento en Alfama", code: "EJEMPLO2", date: day(0), time: "15:00", notes: "Tres noches" },
      { id: "b3", kind: "vuelo", title: "Vuelo de vuelta", code: "EJEMPLO3", date: day(3), time: "19:40", notes: "" },
    ],
    expenses: [
      expense(1, "Vuelos", "Transporte", 36000, "t1"),
      expense(2, "Apartamento", "Alojamiento", 42000, "t2"),
      expense(3, "Entradas a Sintra", "Actividades", 4200, "t3"),
      expense(4, "Cena de Ana y Marta", "Comida", 3800, "t3", ["t1", "t3"]),
    ],
    packing: [
      { id: "p1", text: "Documento de identidad o pasaporte", done: true },
      { id: "p2", text: "Cargador del móvil", done: true },
      { id: "p3", text: "Calzado cómodo", done: false },
      { id: "p4", text: "Paraguas plegable", done: false },
    ],
  };
}
