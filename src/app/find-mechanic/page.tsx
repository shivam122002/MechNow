import Link from "next/link";

export default async function FindMechanic({ searchParams }: { searchParams: Promise<{ location?: string; service?: string }> }) {
  const params = await searchParams;
  return (
    <main className="min-h-screen bg-[#f5f7fa] px-5 py-16 text-[#263746]">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#e2e8f0] bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-[#008f73]">← Back to MECHNOW</Link>
        <p className="mt-9 text-xs font-bold uppercase tracking-[.16em] text-[#008f73]">Mechanic discovery</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#12304a]">Your search is ready to continue.</h1>
        <p className="mt-4 leading-7 text-[#64748b]">The search form submitted successfully. Nearby mechanic discovery will appear here once location search and verified mechanic data are implemented.</p>
        {(params.location || params.service) && <dl className="mt-7 grid gap-3 rounded-xl bg-[#f5f7fa] p-4 text-sm sm:grid-cols-2"><div><dt className="text-[#64748b]">Location</dt><dd className="mt-1 font-semibold">{params.location || "Not provided"}</dd></div><div><dt className="text-[#64748b]">Service</dt><dd className="mt-1 font-semibold">{params.service || "Not selected"}</dd></div></dl>}
        <p className="mt-6 text-xs text-[#64748b]">No mechanic results are shown until real discovery data is available.</p>
      </div>
    </main>
  );
}
