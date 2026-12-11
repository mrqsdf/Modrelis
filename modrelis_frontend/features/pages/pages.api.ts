import {ApiRequestError, type ApiResponse} from "../response.api";
import {fetchWithSession} from "../session.api";

export interface PageDto {
    uuid: string;
    projectUuid: string;
    parentUuid: string | null;
    title: string;
    description: string;
    createdAt: string;
    updatedAt: string;
}

function pagesPath(projectUuid: string, pageUuid?: string) {
    const base = `/api/projects/${encodeURIComponent(projectUuid)}/pages`;
    return pageUuid ? `${base}/${encodeURIComponent(pageUuid)}` : base;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetchWithSession(path, {
        ...init,
        cache: "no-store",
        headers: {
            Accept: "application/json",
            ...(init?.body ? {"Content-Type": "application/json"} : {}),
        },
    });
    if (!response.ok) {
        throw new ApiRequestError(response.status, await response.json().catch(() => undefined));
    }
    return response.json();
}

export function getPages(projectUuid: string, signal?: AbortSignal) {
    return request<PageDto[]>(pagesPath(projectUuid), {signal});
}

export function createPage(projectUuid: string, title: string, parentUuid: string | null) {
    return request<ApiResponse<PageDto>>(pagesPath(projectUuid), {
        method: "POST",
        body: JSON.stringify({title, parentUuid}),
    });
}

export function movePage(projectUuid: string, pageUuid: string, parentUuid: string | null) {
    return request<ApiResponse<PageDto>>(`${pagesPath(projectUuid, pageUuid)}/parent`, {
        method: "PATCH",
        body: JSON.stringify({parentUuid}),
    });
}

export function deletePage(projectUuid: string, pageUuid: string) {
    return request<ApiResponse<null>>(pagesPath(projectUuid, pageUuid), {method: "DELETE"});
}
