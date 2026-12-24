export type ExternalListing = {
  source: "OPENSTREETMAP";
  id: string;
  name: string;
  category: string;
  coords: { lat: number; lng: number };
  km: number;
  phones: string[];
  website?: string;
  hours?: string;
  address: string;
  canBook: false;
};

export function isExternalId(id: string) {
  return /^google-/i.test(id) || /^osm-(node|way|relation)-\d+$/i.test(id);
}

export type GoogleShop = {
  id:string; source:"GOOGLE_PLACES"; canBook:false; name:string; address?:string;
  phone?:string; hours?:string[]; url:string; credits:{provider:string;providerUri?:string}[];
};
