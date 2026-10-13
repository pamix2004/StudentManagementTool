import { cookies } from "next/headers";

/**
 * 
 * This takes auth_token and injects it as Authorization_heade
 * 
 */

export async function fetchApi(apiPath: string):Promise<Response>{
    const cookieStore = await cookies();
    const auth_token = cookieStore.get("auth_token")?.value;


        const response = await fetch(apiPath, {
        cache: 'no-store', // prevents serving cached private data to other users
        headers: {
            'Authorization': `Bearer ${auth_token || ''}`
        }
        });

    return response;
    
}