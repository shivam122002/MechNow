import { Bell, Bike, ChartColumn, Clipboard, Cog, Home, Map, MapPin, Percent, Settings, Shield, Siren, Star, User, Wallet, Wrench, BatteryCharging, Zap, Circle, CircleDot, Disc, Settings2, KeyRound, Fuel, PlugZap, Link2, Thermometer, Droplets, Truck, type LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  home: Home, siren: Siren, clipboard: Clipboard, bike: Bike, map: Map, pin: MapPin, bell: Bell, user: User, settings: Settings,
  wallet: Wallet, star: Star, shield: Shield, wrench: Wrench, cog: Cog, percent: Percent, chart: ChartColumn,
  "battery-charging": BatteryCharging, zap: Zap, circle: Circle, "circle-dot": CircleDot, disc: Disc, "settings-2": Settings2,
  "key-round": KeyRound, fuel: Fuel, "plug-zap": PlugZap, link: Link2, thermometer: Thermometer, droplets: Droplets, truck: Truck,
};
export function Icon({ name, className }: { name: string; className?: string }) {
  const C = MAP[name] ?? Wrench;
  return <C className={className ?? "h-5 w-5"} aria-hidden />;
}
