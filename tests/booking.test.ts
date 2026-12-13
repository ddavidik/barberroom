import { test, expect } from "bun:test";
import content from "../content/barbers.json";
import { barbers, findBarber, parseBarbers } from "../src/domain/barbers";
import { bookingDestination } from "../src/domain/booking";

for (const barber of barbers)
  for (const service of barber.services) {
    test(`${barber.id}/${service.id} preserves provider and service`, () => {
      const result = bookingDestination(barber, service);
      const url = new URL(result.url);
      if (barber.booking.provider === "reservio") {
        expect(result.provider).toBe("reservio");
        expect(url.searchParams.get("serviceId")).toBe(service.reservioServiceId);
        expect(url.searchParams.get("resourceId")).toBe(barber.booking.resourceId || null);
        expect(url.pathname.endsWith("/booking")).toBe(true);
        const trailing = {
          ...barber,
          booking: { ...barber.booking, url: `${barber.booking.url.replace(/\/+$/, "")}///` },
        };
        expect(bookingDestination(trailing, service)).toEqual(result);
      } else expect(result).toEqual({ url: barber.igUrl, provider: "instagram" });
    });
  }
test("invalid IDs and malformed content rejected", () => {
  expect(findBarber("unknown")).toBeUndefined();
  expect(() => parseBarbers([])).toThrow();
  expect(() => parseBarbers([content[0], content[0]])).toThrow();
  expect(() =>
    parseBarbers([{ ...content[0], booking: { provider: "reservio", url: "http://evil.test" } }]),
  ).toThrow();
  expect(() => parseBarbers(content, () => false)).toThrow();
  const barber = barbers[0]!;
  expect(
    bookingDestination(barber, { id: "fallback", label: "Fallback", reservioServiceId: "" }),
  ).toEqual({ url: barber.igUrl, provider: "instagram" });
});
