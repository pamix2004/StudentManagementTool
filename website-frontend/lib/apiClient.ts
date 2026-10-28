import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";

export async function fetchApi(apiPath: string, init: RequestInit = {}): Promise<Response> {
    const cookieStore = await cookies();
    const auth_token = cookieStore.get("auth_token")?.value;

    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (auth_token) {
        headers["Authorization"] = `Bearer ${auth_token}`;
    }

    const response = await fetch(apiPath, {
        ...init,
        cache: "no-store",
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

// Spring Boot error responses are JSON like { "status": 400, "message": "..." }.
export async function readErrorMessage(response: Response, fallback: string): Promise<string> {
    try {
        const data = await response.json();
        if (typeof data.message === "string" && data.message.trim()) {
            return data.message;
        }
    } catch {
        // Body was empty or not JSON.
    }
    return fallback;
}
