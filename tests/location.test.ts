import { expect, it } from "vitest";
import { serviceLocation } from "@/lib/booking-location";

const address = "Test gate, Pune";
it("keeps existing address-only requests immediate",()=>{
  expect(serviceLocation.parse({address})).toEqual({address,servicePoint:null,scheduledAt:null,locationData:null});
});
it("accepts structured human-readable location metadata",()=>{
  const result=serviceLocation.parse({address:"Near Railway Station, Mandsaur, Madhya Pradesh, India",servicePoint:"24.089,75.078",confirmPin:"yes",locationData:JSON.stringify({formattedAddress:"Near Railway Station, Mandsaur, Madhya Pradesh, India",city:"Mandsaur",state:"Madhya Pradesh",postalCode:"458001"})});
  expect(result.locationData).toMatchObject({formattedAddress:"Near Railway Station, Mandsaur, Madhya Pradesh, India",city:"Mandsaur"});
});
it("parses a confirmed pin and IST schedule",()=>{
  const result = serviceLocation.parse({address,timing:"scheduled",scheduledAt:"2099-11-01T13:30",
    servicePoint:"18.55,73.90",confirmPin:"yes"});
  expect(result.scheduledAt?.toISOString()).toBe("2099-11-01T08:00:00.000Z");
  expect(result.servicePoint).toBe("18.55,73.90");
});
it.each([{address:" "},{servicePoint:"18,73"},{servicePoint:"91,73",confirmPin:"yes"},
  {servicePoint:"18,-181",confirmPin:"yes"},{timing:"later"},{timing:"scheduled"},
  {timing:"now",scheduledAt:"2099-11-01T13:30"},{timing:"scheduled",scheduledAt:"2001-11-01T13:30"},
  {timing:"scheduled",scheduledAt:"2099-02-30T13:30"},{timing:"scheduled",scheduledAt:"2099-11-01T13:30Z"}])
("rejects invalid location or schedule %j", fields=>{
  expect(serviceLocation.safeParse({address,...fields}).success).toBe(false);
});
