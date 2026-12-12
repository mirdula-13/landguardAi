import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { searchLocations } from "../services/locationService";
import { LocationDoc } from "../types";

export function Landing() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationDoc[]>([]);
  const navigate = useNavigate();

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    const locations = await searchLocations(q);
    setResults(locations);
  }

  return (
    <div>
      <section className="px-6 py-16 text-center md:py-24">
        <h1 className="mx-auto max-w-2xl text-3xl font-bold leading-tight md:text-5xl">
          Know the Risk. Act Before the Landslide.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-command-muted">
          AI-assisted landslide risk monitoring and emergency decision support for North-Eastern India.
        </p>

        <div className="mx-auto mt-8 max-w-md">
          <div className="flex items-center gap-2 rounded border border-command-border bg-command-panel px-3 py-2">
            <Search size={16} className="text-command-muted" />
            <input
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search your state, district or city"
              className="w-full bg-transparent text-sm outline-none placeholder:text-command-muted"
            />
          </div>
          {results.length > 0 && (
            <div className="mt-2 rounded border border-command-border bg-command-panel text-left">
              {results.map((r) => (
                <button
                  key={r._id}
                  onClick={() => navigate(`/public/location/${r._id}`)}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-white/5"
                >
                  {r.city}, {r.district}, {r.state}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 px-6 pb-16 md:grid-cols-3">
        <div className="rounded border border-command-border bg-command-panel p-4">
          <div className="text-sm font-semibold">Current regional risk</div>
          <p className="mt-1 text-xs text-command-muted">
            View real-time landslide risk levels for your area, explained in plain language.
          </p>
        </div>
        <div className="rounded border border-command-border bg-command-panel p-4">
          <div className="text-sm font-semibold">Active alerts</div>
          <p className="mt-1 text-xs text-command-muted">
            See official warnings issued for your district and nearby areas.
          </p>
        </div>
        <div className="rounded border border-command-border bg-command-panel p-4">
          <div className="text-sm font-semibold">Safety information</div>
          <p className="mt-1 text-xs text-command-muted">
            Find nearby shelters and recommended safety guidance during high-risk periods.
          </p>
        </div>
      </section>
    </div>
  );
}
