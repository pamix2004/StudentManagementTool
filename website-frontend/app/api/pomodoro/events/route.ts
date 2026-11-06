import { cookies } from "next/headers";

// Live updates of the Pomodoro timer, opened by PomodoroTimer with EventSource.
// The browser's EventSource cannot send an Authorization header, and the JWT is in an httpOnly cookie,
// so this Route Handler runs on the server, adds the token, and passes the backend's event stream through.
// Backend: GET /core-service/pomodoro/events, text/event-stream with "pomodoro" events (PomodoroDto as JSON).

function getApiUrl(): string {
  const apiUrl = process.env.API_URL;
  if (apiUrl !== undefined) {
    return apiUrl;
  }
  return "http://localhost:8080";
}

export async function GET(request: Request): Promise<Response> {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get("auth_token");
  if (tokenCookie === undefined) {
    return new Response(null, { status: 401 });
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${getApiUrl()}/core-service/pomodoro/events`, {
      headers: { Authorization: `Bearer ${tokenCookie.value}`, Accept: "text/event-stream" },
      cache: "no-store",
      // Aborted when the tab is closed, which also closes the connection to the backend.
      signal: request.signal,
    });
  } catch {
    // The backend is not running.
    return new Response(null, { status: 502 });
  }

  // Any status other than 200 makes EventSource give up, and the page shows that live updates are off.
  if (!backendResponse.ok) {
    return new Response(null, { status: backendResponse.status });
  }
  if (backendResponse.body === null) {
    return new Response(null, { status: 502 });
  }

  // no-transform stops response compression, which would hold the events back in a buffer.
  return new Response(backendResponse.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
