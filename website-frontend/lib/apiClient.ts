import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";

export async function fetchApi(apiPath: string): Promise<Response> {
    const cookieStore = await cookies();
    const auth_token = cookieStore.get("auth_token")?.value;

    const headers: Record<string, string> = {};
    if (auth_token) {
        headers["Authorization"] = `Bearer ${auth_token}`;
    }

    const response = await fetch(apiPath, {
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
