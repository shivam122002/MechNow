"use client";
import {submitDiscovery} from "./searchIntent";
import { Search } from "lucide-react";
import { Locate } from "./Locate";
import { Button } from "@/components/ui/button";

export function HeroSearch({
  categories,
  area = "",
  service = "",
}: {
  area?: string;
  service?: string;
  categories: { id: string; name: string }[];
}) {
  return (
    <form
      action="/find-mechanic" onSubmit={submitDiscovery}
      className="grid items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-[1fr_1fr_auto]"
    >
      <input type="hidden" name="searchId" />
      <Locate hero query={{location:area}}/>
      <select
        defaultValue={service}
        name="service"
        aria-label="Service"
        className="field min-w-0 h-12"
      >
        <option value="">What&apos;s the problem?</option>
        {categories.map((c) => (
          <option key={c.id}>{c.name}</option>
        ))}
      </select>
      <Button type="submit">
        <Search size={16} />
        Find a Mechanic
      </Button>
    </form>
  );
}
