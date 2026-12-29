"use client";
import { useState } from "react";
import { LocateFixed, MapPin, ExternalLink, Search, Loader2 } from "lucide-react";

function extractCoords(url: string): { lat: string; lng: string } {
  const m = url.match(/q=([-\d.]+),([-\d.]+)/) || url.match(/@([-\d.]+),([-\d.]+)/);
  if (m) return { lat: m[1], lng: m[2] };
  return { lat: "21.4272", lng: "92.0058" };
}

export default function LocationPicker({ defaultUrl }: { defaultUrl: string }) {
  const init = extractCoords(defaultUrl || "");
  const [lat, setLat] = useState(init.lat);
  const [lng, setLng] = useState(init.lng);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [embedUrl, setEmbedUrl] = useState(
    defaultUrl && defaultUrl.includes("maps.google.com")
      ? defaultUrl
      : `https://maps.google.com/maps?q=${init.lat},${init.lng}&z=15&output=embed`,
  );
  const [status, setStatus] = useState("");

  const applyCoords = (newLat: string, newLng: string, msg?: string) => {
    setLat(newLat);
    setLng(newLng);
    if (newLat && newLng) {
      setEmbedUrl(`https://maps.google.com/maps?q=${newLat.trim()},${newLng.trim()}&z=16&output=embed`);
      if (msg) setStatus(msg);
    }
  };

  const searchPlace = async () => {
    const q = query.trim();
    if (!q) return;
    // Check if user pasted a Google Maps URL with @lat,lng or q=lat,lng
    const m = q.match(/@([-\d.]+),([-\d.]+)/) || q.match(/q=([-\d.]+),([-\d.]+)/);
    if (m) {
      applyCoords(m[1], m[2], `Coordinates extracted: ${m[1]}, ${m[2]} — click "Save all sections" below.`);
      return;
    }
    setSearching(true);
    setStatus("Searching location…");
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        const la = Number(data[0].lat).toFixed(6);
        const ln = Number(data[0].lon).toFixed(6);
        applyCoords(la, ln, `Found: ${data[0].display_name} — click "Save all sections" below.`);
      } else {
        setStatus("Location not found. Try a more specific place name or paste a Google Maps link.");
      }
    } catch {
      setStatus("Search failed. You can enter Latitude & Longitude or paste a Google Maps link.");
    } finally {
      setSearching(false);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatus("Geolocation is not supported by your browser.");
      return;
    }
    setStatus("Detecting location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = pos.coords.latitude.toFixed(6);
        const ln = pos.coords.longitude.toFixed(6);
        applyCoords(la, ln, `Location picked: ${la}, ${ln} — click "Save all sections" below.`);
      },
      () => setStatus("Could not get your location. Please allow location permission or search above."),
    );
  };

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="space-y-4">
      <input type="hidden" name="mapEmbed" value={embedUrl} />

      {/* Search place or paste Google Maps link */}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                searchPlace();
              }
            }}
            placeholder="Search place name (e.g. Mirpur DOHS Shopping Complex) or paste Google Maps link…"
            className="w-full rounded-xl border border-ink/15 bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-brass"
          />
        </div>
        <button
          type="button"
          onClick={searchPlace}
          disabled={searching}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-bold text-white transition hover:bg-clay disabled:opacity-60"
        >
          {searching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Search
        </button>
        <button
          type="button"
          onClick={useCurrentLocation}
          className="inline-flex items-center gap-2 rounded-full border border-forest px-4 py-2.5 text-xs font-bold text-forest transition hover:bg-forest hover:text-white"
        >
          <LocateFixed size={15} /> Pick my location
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[140px] flex-1">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute">Latitude</span>
          <input
            value={lat}
            onChange={(e) => applyCoords(e.target.value, lng)}
            placeholder="21.4272"
            className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-brass"
          />
        </label>
        <label className="min-w-[140px] flex-1">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute">Longitude</span>
          <input
            value={lng}
            onChange={(e) => applyCoords(lat, e.target.value)}
            placeholder="92.0058"
            className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-brass"
          />
        </label>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-sand px-4 py-2.5 text-xs font-bold text-ink hover:bg-brass hover:text-white"
        >
          <MapPin size={14} /> Preview on Google Maps <ExternalLink size={12} />
        </a>
      </div>

      {status && <p className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">{status}</p>}

      <div className="h-64 overflow-hidden rounded-2xl border border-ink/10 bg-sand/40">
        <iframe title="Hotel location preview" src={embedUrl} className="h-full w-full border-0" loading="lazy" />
      </div>
      <p className="text-xs text-mute">
        Note: Clicking inside the Google Maps preview does not change the saved pin. Use the <b>Search</b> bar above, paste a Google Maps URL, or click <b>Pick my location</b>, then click <b>Save all sections</b>.
      </p>
    </div>
  );
}
