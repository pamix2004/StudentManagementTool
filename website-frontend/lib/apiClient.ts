import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";

/**
 * Fetch wrapper that takes the auth_token cookie and sends it as the
 * Authorization: Bearer header. If there is no cookie, no Authorization
 * header is sent, so the request reaches the gateway as anonymous.
 *
 * - 401 -> redirects to /login
 * - 403 -> renders app/forbidden.tsx (account not activated), which first
 *          tries to refresh the token in case it was activated elsewhere
 *
 * Both redirect() and forbidden() work by throwing, so callers must await
 * fetchApi and must not wrap it in a try/catch that swallows the error.
 */
export async function fetchApi(apiPath: string): Promise<Response> {
    const cookieStore = await cookies();
    const auth_token = cookieStore.get("auth_token")?.value;

    const headers: Record<string, string> = {};
    if (auth_token) {
        headers["Authorization"] = `Bearer ${auth_token}`;
    }

    const response = await fetch(apiPath, {
        cache: "no-store", // prevents serving cached private data to other users
        headers,
    });

    if (response.status === 401) {
        redirect("/login");
    }
    if (response.status === 403) {
        forbidden();
    }

    return response;
}
