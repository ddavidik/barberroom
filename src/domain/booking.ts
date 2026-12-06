import type { Barber, Booking, Service } from "./barbers";

export type BookingDestination = { url: string; provider: Booking["provider"] };
export const bookingDestination = (barber: Barber, service: Service): BookingDestination => {
  if (barber.booking.provider === "instagram" || !service.reservioServiceId)
    return { url: barber.igUrl, provider: "instagram" };
  const url = new URL(`${barber.booking.url.replace(/\/+$/, "")}/booking`);
  url.searchParams.set("step", "2");
  url.searchParams.set("serviceId", service.reservioServiceId);
  if (barber.booking.resourceId) url.searchParams.set("resourceId", barber.booking.resourceId);
  return { url: url.toString(), provider: "reservio" };
};
