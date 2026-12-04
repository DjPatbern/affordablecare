export type AvailabilitySlot = {
  id: string;
  label: string;
  dateLabel: string;
  startsAt: string;
};

export type Service = {
  id: string;
  name: string;
  category: string;
  description: string;
  longDescription: string;
  durationMinutes: number;
  priceMinor: number | null;
  currency: string | null;
  clinic: {
    id: string;
    name: string;
    location: string;
    address: string;
    timezone: string;
  };
  availability: AvailabilitySlot[];
};

export function formatPrice(
  priceMinor: Service["priceMinor"],
  currency: Service["currency"],
) {
  if (priceMinor === null || !currency || !/^[A-Z]{3}$/.test(currency))
    return "Price not listed";
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(
    priceMinor / 100,
  );
}
