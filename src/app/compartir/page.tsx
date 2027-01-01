import type { Metadata } from "next";
import { SharedTrip } from "@/components/shared-trip";

export const metadata: Metadata = { title: "Viaje compartido, Voyager" };

export default function Page() {
  return <SharedTrip />;
}
