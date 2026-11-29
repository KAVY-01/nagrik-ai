"use client";
import { useState } from "react";

/** One complaint row, three states. The middle copy is live: answering it turns it into the closed state. */
function Row({ state, onAnswer }: { state: "filed" | "claimed" | "closed"; onAnswer?: (fixed: boolean) => void }) {
  const pill = state === "filed" ? ["Open", "bg-[#E8EDE3] text-[#12372A]"] : state === "claimed" ? ["Fix claimed", "bg-[#FBEFD5] text-[#8A5A0B]"] : ["Fixed", "bg-[#D9F2C4] text-[#2E5A10]"];
  return (
    <div data-ui className="w-full max-w-[640px] rounded-xl bg-[#FFFFFF] p-4 text-[#12372A]">
      <div className="flex items-center gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E8EDE3]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-medium">Garbage pile near Rajwada</div>
          <div className="truncate text-[14px] text-[#55625A]">NGR-0021 · Ward 58, Emli Bazaar · Health (Swachh Bharat Mission)</div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-medium ${pill[1]}`}>{pill[0]}</span>
      </div>
      {state === "claimed" && onAnswer && (
        <div className="mt-4 rounded-lg bg-[#E8EDE3] p-4">
          <p className="text-[15px]">The department says it&apos;s fixed. Their photo passed the check: taken 12 m away, after your complaint, garbage gone.</p>
          <p className="mt-2 text-[15px] font-medium">Is it really fixed?</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => onAnswer(true)} className="press h-10 rounded-full bg-[#12372A] px-5 text-[15px] font-medium text-[#F4F6F1] hover:bg-[#1E4D3B]">Yes, fixed</button>
            <button onClick={() => onAnswer(false)} className="press h-10 rounded-full bg-[#DCE3D5] px-5 text-[15px] font-medium hover:bg-[#CFD9C7]">Not fixed</button>
          </div>
        </div>
      )}
      {state === "closed" && <p className="mt-3 text-[14px] text-[#55625A]">Closed by the citizen&apos;s answer, 19 hours after filing.</p>}
    </div>
  );
}

export default function StatesDemo() {
  const [answer, setAnswer] = useState<null | boolean>(null);
  const middle = answer === null ? "claimed" : answer ? "closed" : "filed";
  const steps: [string, "filed" | "claimed" | "closed", boolean][] = [["Filed", "filed", false], [answer === null ? "Fix claimed" : answer ? "You closed it" : "You reopened it", middle, answer === null], ["Closed", "closed", false]];
  return (
    <div className="grid grid-cols-1 gap-14">
      {steps.map(([word, st, live], i) => (
        <div key={i} className="grid grid-cols-1 items-start gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)] md:gap-8">
          <div className="order-2 text-[17px] text-[#55625A] md:order-none md:pt-6 md:text-right md:text-[22px]">{word}</div>
          <div className="order-1 min-w-0 md:order-none">
            <Row state={st} onAnswer={live ? setAnswer : undefined} />
            {i === 1 && answer !== null && (
              <button onClick={() => setAnswer(null)} className="mt-3 text-[14px] text-[#55625A] underline underline-offset-4 hover:text-[#12372A]">Try it again</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
