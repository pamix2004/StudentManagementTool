import { NextResponse, type NextRequest } from "next/server";

// Logout is a route handler (not a Server Action) so the browser does a full page load afterwards.
// That throws away all client state, including pages Next.js keeps hidden in memory,
// so the next user never sees the previous user's data.
export async function POST(request: NextRequest) {
  // 303 makes the browser follow the redirect with GET (307 would re-send the POST to "/").
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.delete("auth_token");
  response.cookies.delete("refresh_token");
  return response;
}
