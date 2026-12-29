import { ApiRequestError, type ApiResponse } from "../response.api";
import { fetchWithSession } from "../session.api";

export interface CardTypeDto {
    title: string;
    uuid: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface CardDto {
    title: string;
    uuid: string;
    cardTypeUUID: string;
    description: string | null;
    fieldValues: CardFieldValue[];
    createdAt: string;
    updatedAt: string;
}

interface CardFieldValue {
    key: string;
    value: string;
}

interface CardTypeUpdate {
    title: string;
    description: string;
}

interface CardUpdate extends CardTypeUpdate {
    fields: CardFieldValue[];
}

interface GetCardsOptions {
    cardTypeUuid?: string;
    signal?: AbortSignal;
}

export async function getCardTypes(
    projectUuid: string,
    signal?: AbortSignal,
): Promise<CardTypeDto[]> {
    const response = await fetchWithSession(
        `/api/projects/${encodeURIComponent(projectUuid)}/card-type`,
        { headers: { Accept: "application/json" }, signal },
    );

    if (!response.ok) {
        throw new Error(`Impossible de récupérer les types de cartes (${response.status})`);
    }

    return response.json();
}

export async function getCards(
    projectUuid: string,
    { cardTypeUuid, signal }: GetCardsOptions = {},
): Promise<CardDto[]> {
    const path = `/api/projects/${encodeURIComponent(projectUuid)}/cards`;
    const url = cardTypeUuid === undefined
        ? path
        : `${path}?${new URLSearchParams({ cardTypeUuid })}`;

    const response = await fetchWithSession(url, {
        headers: { Accept: "application/json" },
        signal,
    });

    if (!response.ok) {
        throw new Error(`Impossible de récupérer les cartes (${response.status})`);
    }

    return response.json();
}

export async function getCard(
    projectUuid: string,
    cardUuid: string,
    signal?: AbortSignal,
): Promise<CardDto> {
    const response = await fetchWithSession(
        `/api/projects/${encodeURIComponent(projectUuid)}/cards/${encodeURIComponent(cardUuid)}`,
        { headers: { Accept: "application/json" }, signal },
    );

    if (!response.ok) {
        throw new Error(`Impossible de récupérer la carte (${response.status})`);
    }

    return response.json();
}

export async function getCardType(
    projectUuid: string,
    cardTypeUuid: string,
    signal?: AbortSignal,
): Promise<CardTypeDto> {
    const response = await fetchWithSession(
        `/api/projects/${encodeURIComponent(projectUuid)}/card-type/${encodeURIComponent(cardTypeUuid)}`,
        { headers: { Accept: "application/json" }, signal },
    );

    if (!response.ok) {
        throw new Error(`Impossible de récupérer le type de carte (${response.status})`);
    }

    return response.json();
}

export type FieldType = "STRING" | "NUMBER" | "CARD";
export interface CardFieldInput {
    field: string;
    obligatory: boolean;
    fieldType: FieldType;
}
export interface CardFieldDto extends CardFieldInput {
    uuid: string;
}

function fieldsPath(projectUuid: string, typeUuid: string) {
    return `/api/projects/${encodeURIComponent(projectUuid)}/card-type/${encodeURIComponent(typeUuid)}/fields`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetchWithSession(path, {
        ...init,
        headers: {
            Accept: "application/json",
            ...(init?.body ? { "Content-Type": "application/json" } : {}),
        },
    });
    if (!response.ok) {
        const error = await response.json().catch(() => undefined);
        throw new ApiRequestError(response.status, error);
    }
    return response.json();
}

export function getCardFields(projectUuid: string, typeUuid: string, signal?: AbortSignal) {
    return request<CardFieldDto[]>(fieldsPath(projectUuid, typeUuid), { signal });
}

export async function createCardType(projectUuid: string, title: string) {
    const result = await request<ApiResponse<CardTypeDto>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/card-type`,
        { method: "POST", body: JSON.stringify({ title }) },
    );
    return result;
}

export async function createCard(projectUuid: string, cardTypeUUID: string, title: string) {
    const result = await request<ApiResponse<CardDto>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/cards`,
        { method: "POST", body: JSON.stringify({ title, cardTypeUUID }) },
    );
    return result;
}

export function moveCard(projectUuid: string, uuid: string, newCardTypeUuid: string) {
    const query = new URLSearchParams({ newCardTypeUuid });
    return request<ApiResponse<CardDto>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/cards/${encodeURIComponent(uuid)}/move?${query}`,
        { method: "POST" },
    );
}

export function deleteCardType(projectUuid: string, uuid: string) {
    return request<void>(
        `/api/projects/${encodeURIComponent(projectUuid)}/card-type/${encodeURIComponent(uuid)}`,
        { method: "DELETE" },
    );
}

export function updateCardType(projectUuid: string, uuid: string, input: CardTypeUpdate) {
    return request<ApiResponse<CardTypeDto>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/card-type/${encodeURIComponent(uuid)}`,
        { method: "POST", body: JSON.stringify(input) },
    );
}

export function updateCard(projectUuid: string, uuid: string, input: CardUpdate) {
    return request<ApiResponse<CardDto>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/cards/${encodeURIComponent(uuid)}/update`,
        { method: "POST", body: JSON.stringify(input) },
    );
}

export async function createCardField(projectUuid: string, typeUuid: string, input: CardFieldInput) {
    const result = await request<ApiResponse<CardFieldDto>>(fieldsPath(projectUuid, typeUuid), {
        method: "POST", body: JSON.stringify(input),
    });
    return result;
}

export async function updateCardField(projectUuid: string, typeUuid: string, uuid: string, input: CardFieldInput) {
    const result = await request<ApiResponse<CardFieldDto>>(
        `${fieldsPath(projectUuid, typeUuid)}/${encodeURIComponent(uuid)}`,
        { method: "POST", body: JSON.stringify(input) },
    );
    return result;
}

export async function deleteCardField(projectUuid: string, typeUuid: string, uuid: string) {
    return request<ApiResponse<null>>(`${fieldsPath(projectUuid, typeUuid)}/${encodeURIComponent(uuid)}`, { method: "DELETE" });
}

export async function deleteCard(projectUuid: string, cardUuid: string) {
    return request<ApiResponse<null>>(
        `/api/projects/${encodeURIComponent(projectUuid)}/cards/${encodeURIComponent(cardUuid)}`,
        { method: "DELETE" },
    );
}
