export const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_SHARED_KEY = process.env.API_SHARED_KEY || "default_secret_key";

export async function fetchFromAPI(endpoint: string, options?: RequestInit) {
    const url = `${API_BASE_URL}${endpoint}`;

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-api-key": API_SHARED_KEY,
        ...options?.headers as any,
    };

    console.log("fetchFromAPI headers:", headers, "to URL:", url);

    const res = await fetch(url, {
        ...options,
        headers,
    });

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || `API Error: ${res.status}`);
    }

    return res.json();
}
