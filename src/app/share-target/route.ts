// Fallback if the service worker isn't running yet: never store the photo on the server, just open the chat.
export async function POST(req: Request) {
  return Response.redirect(new URL("/try?shared=0", req.url), 303);
}
export async function GET(req: Request) {
  return Response.redirect(new URL("/try", req.url), 303);
}
