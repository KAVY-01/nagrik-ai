"use client";
// Browser side: before a photo is shrunk (which strips its labels), look for "made by AI" tags in the original file.
// Same list as src/lib/aiimage.ts. Sent to the server as "ai_meta".
const STRONG = ["trainedalgorithmicmedia", "compositewithtrainedalgorithmicmedia", "made with google ai", "synthid",
  "openai", "dall-e", "dall·e", "chatgpt", "midjourney", "adobe firefly", "stable diffusion", "stability ai", "ideogram", "leonardo.ai"];

export async function aiLabelsInFile(file: File): Promise<string> {
  try {
    const head = new Uint8Array(await file.slice(0, 2 * 1024 * 1024).arrayBuffer());
    const tail = file.size > 2 * 1024 * 1024 ? new Uint8Array(await file.slice(file.size - 256 * 1024).arrayBuffer()) : new Uint8Array();
    let s = "";
    for (const b of head) s += String.fromCharCode(b);
    for (const b of tail) s += String.fromCharCode(b);
    s = s.toLowerCase();
    const found = STRONG.filter((m) => s.includes(m));
    if (/(creatortool|software|generator|digitalsourcetype|credit)[^<>]{0,120}(gemini|imagen|google ai)/i.test(s)) found.push("google ai");
    return [...new Set(found)].join(",");
  } catch { return ""; }
}
