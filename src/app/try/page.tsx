import type { Metadata, Viewport } from "next";
import TryForm from "@/components/TryForm";

export const metadata: Metadata = {
  title: "Try it · Nagrik AI",
  description: "File a test civic complaint for Indore with a photo, voice note or text, without WhatsApp.",
};
export const viewport: Viewport = { themeColor: "#f5f5f4" };

export default function TryPage() {
  return (
    <main className="min-h-dvh bg-stone-100 text-neutral-900">
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-[max(env(safe-area-inset-top),20px)]">
        <header className="mb-5">
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Nagrik AI · Indore
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Try it without WhatsApp</h1>
          <p className="mt-1 text-[15px] text-neutral-600">
            This is the same AI and routing the WhatsApp bot uses. Send a photo, a voice note or text, pin it on the map,
            and see which IMC department it goes to.
          </p>
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
            Test mode: complaints filed here appear on the public <a href="/map" className="underline">live map</a> as demo entries. Please don&apos;t include faces or number plates.
          </p>
        </header>
        <TryForm />
      </div>
    </main>
  );
}
