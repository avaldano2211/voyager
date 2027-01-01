import { TripView } from "@/components/trip-view";

export default async function TripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TripView id={id} />;
}
