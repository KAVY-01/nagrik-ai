"use client";
import dynamic from "next/dynamic";

// Client-only: the chat restores itself from sessionStorage and stamps local times.
const TryChat = dynamic(() => import("./TryChat"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full flex-col bg-sand-light">
      <div className="h-[68px] bg-forest" />
      <div className="grain flex-1" />
    </div>
  ),
});

export default function TryChatLoader() {
  return <TryChat />;
}
