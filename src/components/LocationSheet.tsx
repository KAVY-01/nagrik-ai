"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const PinPicker = dynamic(() => import("./PinPicker"), {
 ssr: false,
 loading: () => <div className="grid h-[220px] place-items-center bg-[#E8EDE3] text-[14px] text-[#55625A]">Loading map…</div>,
});

export type Pin = { lat: number; lng: number; label?: string };
type Place = { name: string; area: string; lat: number; lng: number };
export type LocationMode = "choose" | "locate" | "search" | "map";

const SPOTS: Place[] = [
 { name: "Rajwada", area: "Old city", lat: 22.7186, lng: 75.8551 },
 { name: "Vijay Nagar", area: "Square", lat: 22.7533, lng: 75.8937 },
 { name: "Palasia", area: "Square", lat: 22.7244, lng: 75.8869 },
 { name: "Sarafa Bazaar", area: "Old city", lat: 22.7179, lng: 75.8569 },
];

const PinIcon = ({ className = "h-5 w-5" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>;
const LocateIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>;
const SearchIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;

/** One screen with every way to say where the problem is: current location, type an address, tap the map, or a popular spot. */
export default function LocationSheet({ mode, onClose, onSend }: { mode: LocationMode; onClose: () => void; onSend: (p: Pin) => void }) {
 const [picked, setPicked] = useState<Place | null>(null);
 const [locating, setLocating] = useState(false);
 const [locErr, setLocErr] = useState<string | null>(null);
 const [q, setQ] = useState("");
 const [results, setResults] = useState<Place[]>([]);
 const [searching, setSearching] = useState(false);
 const inputRef = useRef<HTMLInputElement>(null);
 const started = useRef(false);
 // Where the person roughly is (only if they already allowed location): makes searches like "Sai Residency" find the nearby one.
 const [near, setNear] = useState<{ lat: number; lng: number } | null>(null);

 // Turn a point into words people recognise ("Old A. B. Road, Indore").
 const describe = async (lat: number, lng: number, fallback: string) => {
  setPicked({ name: fallback, area: "Finding the address…", lat, lng });
  const d = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`).then((r) => r.json()).catch(() => null);
  setPicked((p) => (p && p.lat === lat && p.lng === lng ? { name: d?.result?.name ?? fallback, area: d?.result?.area ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng } : p));
 };

 const locate = () => {
  setLocErr(null);
  if (!navigator.geolocation) { setLocErr("This browser can't share location. Type the address or tap the map."); return; }
  setLocating(true);
  navigator.geolocation.getCurrentPosition(
   (p) => { setLocating(false); void describe(p.coords.latitude, p.coords.longitude, "Your current location"); },
   (e) => { setLocating(false); setLocErr(e.code === 1 ? "Location permission is off. Allow it in your browser, or type the address below." : "Couldn't find you right now. Type the address or tap the map."); },
   { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
  );
 };

 useEffect(() => {
  if (started.current) return;
  started.current = true;
  if (mode === "locate") setTimeout(locate, 0);
  if (mode === "search") setTimeout(() => inputRef.current?.focus(), 250);
  navigator.permissions?.query({ name: "geolocation" as PermissionName }).then((st) => {
   if (st.state === "granted") navigator.geolocation.getCurrentPosition((p) => setNear({ lat: p.coords.latitude, lng: p.coords.longitude }), () => {}, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 // Address search, debounced
 useEffect(() => {
  const term = q.trim();
  if (term.length < 2) return;
  const t = setTimeout(async () => {
   const at = picked ?? near;
   const bias = at ? `&bias=${at.lat},${at.lng}` : "";
   const d = await fetch(`/api/geocode?q=${encodeURIComponent(term)}${bias}`).then((r) => r.json()).catch(() => null);
   setResults(Array.isArray(d?.results) ? d.results : []);
   setSearching(false);
  }, 350);
  return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [q]);

 const choose = (p: Place) => { setPicked(p); setQ(""); setResults([]); };

 return (
  <div className="anim-fade absolute inset-0 z-40 flex flex-col justify-end bg-black/40 md:items-center md:justify-center md:p-6" onClick={onClose}>
   <div role="dialog" aria-label="Share the location" onClick={(e) => e.stopPropagation()}
    className="anim-sheet flex max-h-[94dvh] w-full flex-col overflow-hidden bg-white md:max-w-[540px] md:rounded-[28px]">
    <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-4">
     <div>
      <h3 className="text-[20px] font-semibold">Where is the problem?</h3>
      <p className="text-[14px] text-[#55625A]">समस्या कहाँ है? Pick any one way.</p>
     </div>
     <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center text-[22px] text-[#55625A] transition hover:bg-[#E8EDE3]">×</button>
    </div>

    <div className="flex-1 overflow-y-auto px-5 pb-4">
     {/* 1. Current location */}
     <button onClick={locate} disabled={locating}
      className="mt-2 flex h-14 w-full items-center gap-3 bg-[#12372A] px-4 text-left text-white transition hover:bg-[#1E4D3B] active:scale-[0.99] disabled:opacity-70">
      <LocateIcon />
      <span className="flex-1">
       <span className="block text-[16px] font-medium">{locating ? "Finding you…" : "Use my current location"}</span>
       <span className="block text-[12.5px] text-white/70">If you&apos;re standing at the problem right now</span>
      </span>
     </button>
     {locErr && <p className="mt-2 bg-[#fdecea] px-3 py-2 text-[14px] text-[#b42318]">{locErr}</p>}

     {/* 2. Type an address */}
     <div className="relative mt-3">
      <div className="flex h-14 items-center gap-3 border-2 border-[#12372A] bg-white px-4 focus-within:border-[#12372A]">
       <SearchIcon />
       <input ref={inputRef} id="loc-search" value={q} onChange={(e) => { setQ(e.target.value); setSearching(e.target.value.trim().length >= 2); }} placeholder="Search any address in India"
        autoComplete="off" enterKeyHint="search"
        className="h-full flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#6B7A70]" />
       {searching && <span className="h-4 w-4 animate-spin border-2 border-[#e5e5e5] border-t-[#12372A]" />}
      </div>
      {q.trim().length >= 2 && !searching && (
       <ul className="mt-1.5 overflow-hidden border-2 border-[#12372A]">
        {results.length === 0 && <li className="px-4 py-3 text-[14px] text-[#55625A]">No match. Add the area and city (e.g. &quot;Sai Residency, Medipally, Hyderabad&quot;), or tap the map.</li>}
        {results.map((r) => (
         <li key={`${r.lat},${r.lng}`}>
          <button onClick={() => choose(r)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-[#E8EDE3]">
           <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#6B7A70]" />
           <span><span className="block text-[15px] font-medium">{r.name}</span><span className="block text-[13px] text-[#55625A]">{r.area}</span></span>
          </button>
         </li>
        ))}
       </ul>
      )}
     </div>

     {/* 3. Popular spots (Indore, our first city): hidden when the person is clearly elsewhere in India */}
     {(!near || Math.abs(near.lat - 22.72) + Math.abs(near.lng - 75.86) < 1.5) && <>
     <p className="mb-2 mt-3 text-[12.5px] font-medium text-[#6B7A70]">Popular in Indore</p>
     <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {SPOTS.map((s) => (
       <button key={s.name} onClick={() => choose(s)}
        className={`h-9 shrink-0 px-3.5 text-[14px] font-medium transition active:scale-95 ${picked?.name === s.name ? "bg-[#12372A] text-white" : "border-2 border-[#12372A] hover:bg-[#E8EDE3]"}`}>
        {s.name}
       </button>
      ))}
     </div>
     </>}

     {/* 4. Tap the map */}
     <p className="mb-2 mt-4 text-[13px] font-medium text-[#55625A]">Or tap the exact spot on the map</p>
     <div className={`overflow-hidden ${mode === "map" ? "ring-2 ring-[#12372A]" : ""}`}>
      <PinPicker value={picked} onChange={(p) => void describe(p.lat, p.lng, "Pinned on the map")} />
     </div>
    </div>

    {/* Chosen place + send */}
    <div className="border-t-2 border-[#12372A] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
     {picked ? (
      <div className="mb-3 flex items-start gap-3">
       <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center bg-[#fdecea] text-[#c0281b]"><PinIcon className="h-4 w-4" /></span>
       <div className="min-w-0"><div className="truncate text-[15px] font-semibold">{picked.name}</div><div className="truncate text-[13px] text-[#55625A]">{picked.area}</div></div>
      </div>
     ) : (
      <p className="mb-3 text-[14px] text-[#55625A]">Choose a place above. You&apos;ll see it here before sending.</p>
     )}
     <button disabled={!picked} onClick={() => picked && onSend({ lat: picked.lat, lng: picked.lng, label: picked.area && !picked.area.startsWith("Finding") ? `${picked.name}, ${picked.area.split(",")[0]}` : picked.name })}
      className="h-12 w-full bg-[#12372A] text-[16px] font-medium text-white transition hover:bg-[#1E4D3B] active:scale-[0.99] disabled:bg-[#E3E8DD] disabled:text-[#6B7A70]">
      {picked ? "Send this location" : "Pick a location first"}
     </button>
    </div>
   </div>
  </div>
 );
}
