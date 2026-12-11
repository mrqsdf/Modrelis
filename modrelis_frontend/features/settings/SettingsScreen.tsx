"use client";

import { useEffect, useState } from "react";
import ActionForm from "../ActionForm";
import { useApiFeedback } from "../ApiFeedback";
import { getProjects } from "../projects/project.api";
import type { ProjectDto } from "../projects/project.types";
import { ApiRequestError } from "../response.api";
import {
    createUser, getMembers, getPermissions, getRoles, getUsers, removeMember,
    saveGlobalRole, saveMember, saveRole, updateUser,
    type Member, type Permission, type Role, type SettingsUser,
} from "./settings.api";

const panel = "space-y-4 rounded-[10px] bg-(--tonal-a10) p-4 sm:p-5";
const input = "w-full rounded-md border border-white/15 bg-(--tonal-a0) px-3 py-2";
const secondary = "rounded-md bg-(--tonal-a20) px-3 py-2 text-sm hover:bg-(--tonal-a30) disabled:opacity-50";
const sections = ["Utilisateurs", "Rôles", "Membres des projets"] as const;
const roleLabels = new Map([
    ["ROLE_ADMIN", "Administrateur"],
    ["ROLE_PROJECT_CREATOR", "Créateur de projets"],
    ["ROLE_PROJECT_OWNER", "Propriétaire"],
    ["ROLE_PROJECT_EDITOR", "Éditeur"],
    ["ROLE_PROJECT_READER", "Lecteur"],
]);

const permissionActions = new Map([
    ["read", "Consulter"], ["create", "Créer"], ["update", "Modifier"],
    ["delete", "Supprimer"], ["manage", "Gérer"],
]);
const permissionTargets = new Map([
    ["card", "les cartes"], ["card_type", "les types de carte"], ["project", "les projets"],
    ["members", "les membres"], ["user", "les utilisateurs"], ["role", "les rôles"],
    ["permission", "les permissions"],
]);

function permissionLabel(key: string) {
    const operation = key.split(".")[2] ?? "";
    const separator = operation.indexOf("_");
    const action = permissionActions.get(operation.slice(0, separator));
    const target = permissionTargets.get(operation.slice(separator + 1));
    return action && target ? `${action} ${target}` : key;
}

function roleLabel(role: Role) {
    return roleLabels.get(role.name) ?? role.name;
}

function ordered<T>(items: T[], label: (item: T) => string) {
    return [...items].sort((a, b) => label(a).localeCompare(label(b), "fr"));
}

function upsert<T extends { id: string }>(items: T[], item: T) {
    return items.some(previous => previous.id === item.id)
        ? items.map(previous => previous.id === item.id ? item : previous)
        : [...items, item];
}

function errorText(error: unknown) {
    if (error instanceof ApiRequestError && error.status === 403) {
        return "Ces paramètres sont accessibles aux administrateurs.";
    }
    return error instanceof Error ? error.message : "Impossible de charger les paramètres.";
}

export default function SettingsScreen() {
    const [section, setSection] = useState<(typeof sections)[number]>("Utilisateurs");
    const [users, setUsers] = useState<SettingsUser[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [projects, setProjects] = useState<ProjectDto[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        Promise.all([getUsers(signal), getRoles(signal), getPermissions(signal), getProjects(signal)])
            .then(([users, roles, permissions, projects]) => {
                if (signal.aborted) return;
                setUsers(users);
                setRoles(roles);
                setPermissions(permissions);
                setProjects(projects);
            })
            .catch((error: unknown) => {
                if (!signal.aborted) setError(errorText(error));
            })
            .finally(() => {
                if (!signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, []);

    if (loading) return <p role="status">Chargement des paramètres…</p>;
    if (error) return <p role="alert" className="text-red-300">{error}</p>;

    return (
        <>
            <nav aria-label="Sections des paramètres" className="flex flex-wrap gap-2">
                {sections.map(label => (
                    <button type="button" key={label} aria-pressed={section === label}
                            onClick={() => setSection(label)}
                            className={`${secondary} aria-pressed:bg-(--primary-a10)`}>
                        {label}
                    </button>
                ))}
            </nav>
            {section === "Utilisateurs" && <UsersPanel users={users} roles={roles}
                onSave={user => setUsers(items => upsert(items, user))}/>}
            {section === "Rôles" && <RolesPanel roles={roles} permissions={permissions}
                onSave={role => setRoles(items => upsert(items, role))}/>}
            {section === "Membres des projets" && <ProjectsPanel projects={projects} users={users}
                roles={roles.filter(role => !role.adminRole)}/>}
        </>
    );
}

function UserFields({ user }: { user?: SettingsUser }) {
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
                <span>Nom d’utilisateur</span>
                <input className={input} name="username" required minLength={3} maxLength={255} defaultValue={user?.username}/>
            </label>
            <label className="block space-y-1">
                <span>Adresse e-mail</span>
                <input className={input} name="email" type="email" required maxLength={255} defaultValue={user?.email}/>
            </label>
        </div>
    );
}

function userInput(form: FormData) {
    return { username: String(form.get("username")).trim(), email: String(form.get("email")).trim() };
}

function UsersPanel({ users, roles, onSave }: {
    users: SettingsUser[]; roles: Role[]; onSave: (user: SettingsUser) => void;
}) {
    const { confirm, succeed } = useApiFeedback();
    const globalRoles = ordered(roles.filter(role => role.adminRole), roleLabel);
    return (
        <section aria-label="Utilisateurs" className="space-y-4">
            <details className={panel}>
                <summary className="cursor-pointer">Ajouter un utilisateur</summary>
                <ActionForm label="Créer l’utilisateur" action={async form => {
                    onSave(await confirm(createUser({ ...userInput(form), password: String(form.get("password")) })));
                }}>
                    <UserFields/>
                    <label className="block space-y-1">
                        <span>Mot de passe initial</span>
                        <input className={input} name="password" type="password" autoComplete="new-password" required
                               minLength={12} maxLength={72} aria-describedby="password-length"/>
                        <span id="password-length" className="text-sm text-zinc-300">Au moins 12 caractères, dans la limite de 72 octets.</span>
                    </label>
                </ActionForm>
            </details>
            {users.length === 0 && <p>Aucun utilisateur.</p>}
            {ordered(users, user => user.username).map(user => (
                <details key={user.id} className={panel}>
                    <summary className="cursor-pointer wrap-break-word">
                        {user.username} <span className="text-sm text-zinc-300">· {user.email}</span>
                    </summary>
                    <ActionForm label="Enregistrer le profil" resetOnSuccess={false} action={async form => {
                        onSave(await confirm(updateUser(user.id, userInput(form))));
                    }}>
                        <UserFields user={user}/>
                    </ActionForm>
                    <div className="border-t border-white/15 pt-4">
                        <ActionForm label="Enregistrer le rôle global" resetOnSuccess={false} action={async form => {
                            const roleId = String(form.get("roleId")) || null;
                            await saveGlobalRole(user.id, roleId);
                            onSave({ ...user, globalRoleId: roleId });
                            succeed("Rôle global enregistré.");
                        }}>
                            <label className="block space-y-1">
                                <span>Rôle global</span>
                                <select className={input} name="roleId" defaultValue={user.globalRoleId ?? ""}>
                                    <option value="">Aucun rôle global</option>
                                    {globalRoles.map(role => <option key={role.id} value={role.id}>{roleLabel(role)}</option>)}
                                </select>
                            </label>
                        </ActionForm>
                    </div>
                </details>
            ))}
        </section>
    );
}

function RoleForm({ role, permissions, onSave }: {
    role?: Role; permissions: Permission[]; onSave: (role: Role) => void;
}) {
    const { succeed } = useApiFeedback();
    return (
        <ActionForm label={role ? "Enregistrer le rôle" : "Créer le rôle"} resetOnSuccess={!role} action={async form => {
            const name = String(form.get("name")).trim();
            if (!name) throw new Error("Saisis un nom de rôle.");
            onSave(await saveRole({
                name,
                adminRole: role?.adminRole ?? form.get("scope") === "global",
                permissionIds: form.getAll("permissions").map(String),
            }, role?.id));
            succeed(role ? "Rôle modifié." : "Rôle créé.");
        }}>
            <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                    <span>Nom du rôle</span>
                    <input className={input} name="name" required maxLength={255}
                           readOnly={role?.fixedName} defaultValue={role?.name}/>
                </label>
                <label className="block space-y-1">
                    <span>Portée</span>
                    <select className={input} name="scope" disabled={!!role} defaultValue={role?.adminRole ? "global" : "project"}>
                        <option value="project">Projet</option>
                        <option value="global">Administration globale</option>
                    </select>
                </label>
            </div>
            <fieldset className="space-y-2">
                <legend className="pb-2">Permissions</legend>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ordered(permissions, permission => permissionLabel(permission.key)).map(permission => (
                        <label key={permission.id} className="flex items-start gap-2 rounded-md bg-(--tonal-a0) p-2 text-sm">
                            <input type="checkbox" className="mt-1" name="permissions" value={permission.id}
                                   defaultChecked={role?.permissionIds.includes(permission.id)}/>
                            <span className="wrap-break-word">{permissionLabel(permission.key)}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
        </ActionForm>
    );
}

function RolesPanel({ roles, permissions, onSave }: {
    roles: Role[]; permissions: Permission[]; onSave: (role: Role) => void;
}) {
    return (
        <section aria-label="Rôles" className="space-y-4">
            <details className={panel}>
                <summary className="cursor-pointer">Créer un rôle</summary>
                <RoleForm permissions={permissions} onSave={onSave}/>
            </details>
            {ordered(roles, roleLabel).map(role => (
                <details key={role.id} className={panel}>
                    <summary className="cursor-pointer wrap-break-word">
                        {roleLabel(role)} <span className="text-sm text-zinc-300">· {role.adminRole ? "Global" : "Projet"}</span>
                    </summary>
                    {role.protectedRole ? (
                        <>
                            <p className="text-sm text-zinc-300">Rôle administrateur protégé.</p>
                            <ul className="grid gap-2 text-sm sm:grid-cols-2">
                                {permissions.filter(permission => role.permissionIds.includes(permission.id)).map(permission =>
                                    <li key={permission.id}>{permissionLabel(permission.key)}</li>)}
                            </ul>
                        </>
                    ) : <RoleForm role={role} permissions={permissions} onSave={onSave}/>}
                </details>
            ))}
        </section>
    );
}

function ProjectsPanel({ projects, users, roles }: { projects: ProjectDto[]; users: SettingsUser[]; roles: Role[] }) {
    const [projectId, setProjectId] = useState("");
    if (projects.length === 0) return <p>Aucun projet à configurer.</p>;
    return (
        <section aria-label="Membres des projets" className="space-y-4">
            <label className="block max-w-md space-y-1">
                <span>Projet</span>
                <select className={input} value={projectId} onChange={event => setProjectId(event.target.value)}>
                    <option value="">Choisir un projet</option>
                    {ordered(projects, project => project.name).map(project =>
                        <option key={project.uuid} value={project.uuid}>{project.name}</option>)}
                </select>
            </label>
            {projectId && <MembersPanel key={projectId} projectId={projectId} users={users} roles={ordered(roles, roleLabel)}/>}
        </section>
    );
}

function MembersPanel({ projectId, users, roles }: { projectId: string; users: SettingsUser[]; roles: Role[] }) {
    const [members, setMembers] = useState<Member[]>();
    const [error, setError] = useState<string>();
    const { succeed } = useApiFeedback();
    useEffect(() => {
        const controller = new AbortController();
        void getMembers(projectId, controller.signal).then(result => {
            if (!controller.signal.aborted) setMembers(result);
        }).catch((error: unknown) => {
            if (!controller.signal.aborted) setError(errorText(error));
        });
        return () => controller.abort();
    }, [projectId]);

    if (error) return <p role="alert" className="text-red-300">{error}</p>;
    if (!members) return <p role="status">Chargement des membres…</p>;
    const availableUsers = ordered(users.filter(user => !members.some(member => member.userId === user.id)), user => user.username);
    return (
        <>
            {availableUsers.length > 0 && roles.length > 0 && (
                <div className={panel}>
                    <h2 className="text-lg">Ajouter un membre</h2>
                    <ActionForm label="Ajouter au projet" action={async form => {
                        const member = await saveMember(projectId, String(form.get("userId")), String(form.get("roleId")));
                        setMembers(items => [...(items ?? []).filter(item => item.userId !== member.userId), member]);
                        succeed("Membre ajouté au projet.");
                    }}>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="block space-y-1">
                                <span>Utilisateur</span>
                                <select name="userId" className={input} required defaultValue="">
                                    <option value="">Choisir un utilisateur</option>
                                    {availableUsers.map(user => <option key={user.id} value={user.id}>{user.username} · {user.email}</option>)}
                                </select>
                            </label>
                            <MemberRoleSelect roles={roles}/>
                        </div>
                    </ActionForm>
                </div>
            )}
            {members.length === 0 && <p>Aucun membre dans ce projet.</p>}
            {ordered(members, member => member.username).map(member => (
                <div key={member.userId} className={panel}>
                    <h2 className="wrap-break-word">{member.username} <span className="text-sm text-zinc-300">· {member.email}</span></h2>
                    <ActionForm label="Enregistrer le rôle" resetOnSuccess={false} action={async form => {
                        const updated = await saveMember(projectId, member.userId, String(form.get("roleId")));
                        setMembers(items => items?.map(item => item.userId === updated.userId ? updated : item));
                        succeed("Rôle du membre enregistré.");
                    }}>
                        <MemberRoleSelect roles={roles} roleId={member.roleId}/>
                    </ActionForm>
                    <RemoveMemberButton projectId={projectId} member={member}
                        onRemove={() => setMembers(items => items?.filter(item => item.userId !== member.userId))}/>
                </div>
            ))}
        </>
    );
}

function MemberRoleSelect({ roles, roleId = "" }: { roles: Role[]; roleId?: string }) {
    return (
        <label className="block space-y-1">
            <span>Rôle dans le projet</span>
            <select className={input} name="roleId" required defaultValue={roleId}>
                <option value="">Choisir un rôle</option>
                {roles.map(role => <option key={role.id} value={role.id}>{roleLabel(role)}</option>)}
            </select>
        </label>
    );
}

function RemoveMemberButton({ projectId, member, onRemove }: { projectId: string; member: Member; onRemove: () => void }) {
    const [pending, setPending] = useState(false);
    const { succeed, fail } = useApiFeedback();
    async function handleRemove() {
        if (pending || !window.confirm(`Retirer ${member.username} de ce projet ?`)) return;
        setPending(true);
        try {
            await removeMember(projectId, member.userId);
            onRemove();
            succeed("Membre retiré du projet.");
        } catch (error) {
            fail(error);
            setPending(false);
        }
    }
    return <button type="button" disabled={pending} onClick={handleRemove}
                   className="rounded-md bg-(--danger-a0) px-3 py-2 text-sm hover:bg-(--danger-a10) disabled:opacity-50">
        {pending ? "Retrait…" : "Retirer du projet"}
    </button>;
}
