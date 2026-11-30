import { NextResponse, type NextRequest } from "next/server";

// Nur optimistischer Check (Cookie vorhanden?). Echte Prüfung: (app)/layout.tsx und jede API-Route.
export function proxy(req: NextRequest) {
  if (!req.cookies.has("session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/lobby", "/slots/:path*", "/roulette", "/leaderboard", "/profil", "/admin"],
};
