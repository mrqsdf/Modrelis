import { ApiRequestError, type ApiResponse } from "../response.api";
import { fetchWithSession } from "../session.api";

export type SettingsUser = { id: string; email: string; username: string; globalRoleId: string | null };
export type Permission = { id: string; key: string };
export type Role = {
    id: string;
    name: string;
    adminRole: boolean;
    permissionIds: string[];
    protectedRole: boolean;
    fixedName: boolean;
};
export type Member = { userId: string; username: string; email: string; roleId: string };
export type ProjectOption = { uuid: string; name: string };
type UserInput = { email: string; username: string };
type RoleInput = Pick<Role, "name" | "adminRole" | "permissionIds">;

async function request<T>(path: string, { method = "GET", body, signal }: {
    method?: string; body?: object; signal?: AbortSignal;
} = {}): Promise<T> {
    const response = await fetchWithSession(path, {
        method, signal,
        headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
    });
    if (!response.ok) {
        throw new ApiRequestError(response.status, await response.json().catch(() => undefined));
    }
    return response.status === 204 ? undefined as T : response.json();
}

export const getUsers = (signal: AbortSignal) => request<SettingsUser[]>("/api/users", { signal });
export const getRoles = (signal: AbortSignal) => request<Role[]>("/api/settings/roles", { signal });
export const getPermissions = (signal: AbortSignal) => request<Permission[]>("/api/settings/permissions", { signal });
export const getSettingsProjects = (signal: AbortSignal) => request<ProjectOption[]>("/api/settings/projects", { signal });
export const createUser = (body: UserInput & { password: string }) =>
    request<ApiResponse<SettingsUser>>("/api/users", { method: "POST", body });
export const updateUser = (id: string, body: UserInput) =>
    request<ApiResponse<SettingsUser>>(`/api/users/${encodeURIComponent(id)}/update`, { method: "POST", body });
export const deleteUser = (id: string) =>
    request<void>(`/api/users/${encodeURIComponent(id)}`, { method: "DELETE" });
export const saveGlobalRole = (id: string, roleId: string | null) =>
    request<void>(`/api/settings/users/${encodeURIComponent(id)}/global-role`, { method: "PUT", body: { roleId } });

export const saveRole = (body: RoleInput, id?: string) =>
    request<Role>(id ? `/api/settings/roles/${encodeURIComponent(id)}` : "/api/settings/roles", {
        method: id ? "PUT" : "POST", body,
    });

const membersPath = (projectId: string) => `/api/settings/projects/${encodeURIComponent(projectId)}/members`;
export const getMembers = (projectId: string, signal: AbortSignal) =>
    request<Member[]>(membersPath(projectId), { signal });
export const saveMember = (projectId: string, userId: string, roleId: string) =>
    request<Member>(`${membersPath(projectId)}/${encodeURIComponent(userId)}`, { method: "PUT", body: { roleId } });
export const removeMember = (projectId: string, userId: string) =>
    request<void>(`${membersPath(projectId)}/${encodeURIComponent(userId)}`, { method: "DELETE" });
