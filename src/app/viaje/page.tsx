import { Suspense } from "react";
import { TripPage } from "@/components/trip-page";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Cargando…</p>}>
      <TripPage />
    </Suspense>
  );
}
