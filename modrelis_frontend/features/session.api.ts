import { ApiRequestError } from "./response.api";

async function fetchWithCsrf(path: string, init: RequestInit) {
    const headers = new Headers(init.headers);
    const method = (init.method ?? "GET").toUpperCase();

    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
        const response = await fetch("/api/logging/csrf", {
            headers: { Accept: "application/json" },
            cache: "no-store",
            signal: init.signal,
        });
        if (!response.ok) return response;

        const csrf: { headerName: string; token: string } = await response.json();
        headers.set(csrf.headerName, csrf.token);
    }

    return fetch(path, { ...init, headers });
}

export async function fetchWithSession(path: string, init: RequestInit = {}) {
    const response = await fetchWithCsrf(path, init);
    if (response.status === 401) {
        window.location.replace("/login/");
    }
    return response;
}

export async function login(email: string, password: string) {
    const response = await fetchWithCsrf("/api/logging/login", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        throw new ApiRequestError(response.status, await response.json().catch(() => undefined));
    }
}

export async function logout() {
    const response = await fetchWithSession("/api/logging/logout", { method: "POST" });
    if (!response.ok) {
        throw new ApiRequestError(response.status, await response.json().catch(() => undefined));
    }
}
