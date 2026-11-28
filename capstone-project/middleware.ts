import { NextResponse, type NextRequest } from "next/server";

// Lets the phone app's web preview (run on your own computer with
// "npx expo start --web") call this website's /api routes while testing.
// Only these local test addresses are allowed. Real visitors and the
// installed phone apps are not affected by this.
//
// Note: this is "middleware.ts" (not "proxy.ts") on purpose. Cloudflare
// hosting only supports the middleware style right now.
const DEV_APP_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:(8081|19006))?$/;

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, X-Client, X-Device-Token",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin") ?? "";
  const allowed = DEV_APP_ORIGIN.test(origin);

  // The browser's "may I?" check before the real request.
  if (request.method === "OPTIONS" && allowed) {
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
  }

  const response = NextResponse.next();
  if (allowed) {
    for (const [key, value] of Object.entries(corsHeaders(origin))) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
