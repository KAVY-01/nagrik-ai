"use client";
import dynamic from "next/dynamic";

// Client-only: reads the passcode from sessionStorage and the camera/location APIs.
const OfficerConsole = dynamic(() => import("./OfficerConsole"), { ssr: false, loading: () => <div className="min-h-dvh bg-sand-light" /> });
export default function OfficerLoader() { return <OfficerConsole />; }
