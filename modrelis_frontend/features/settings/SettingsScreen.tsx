"use client";

import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import ActionForm from "../ActionForm";
import ContextMenu, { useContextMenu } from "../ui/ContextMenu";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import TextField from "../ui/TextField";
import styles from "./Settings.module.css";
import { useApiFeedback } from "../ApiFeedback";
import { ApiRequestError } from "../response.api";
import {
    createUser, deleteUser, getMembers, getPermissions, getRoles, getSettingsProjects, getUsers, removeMember,
    saveGlobalRole, saveMember, saveRole, updateUser,
    type Member, type Permission, type ProjectOption, type Role, type SettingsUser,
} from "./settings.api";

const input = "workspace-input";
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
    ["permission", "les permissions"], ["page", "les pages"],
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
    const [projects, setProjects] = useState<ProjectOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        Promise.all([getUsers(signal), getRoles(signal), getPermissions(signal), getSettingsProjects(signal)])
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
    if (error) return <p role="alert" className="field-error">{error}</p>;

    return (
        <>
            <nav aria-label="Sections des paramètres" className={styles.tabs}>
                {sections.map(label => (
                    <button type="button" key={label} aria-pressed={section === label}
                            onClick={() => setSection(label)}>
                        {label}
                    </button>
                ))}
            </nav>
            {section === "Utilisateurs" && <UsersPanel users={users} roles={roles}
                onSave={user => setUsers(items => upsert(items, user))}
                onRemove={id => setUsers(items => items.filter(user => user.id !== id))}/>}
            {section === "Rôles" && <RolesPanel roles={roles} permissions={permissions}
                onSave={role => setRoles(items => upsert(items, role))}/>}
            {section === "Membres des projets" && <ProjectsPanel projects={projects} users={users}
                roles={roles.filter(role => !role.adminRole)}/>}
        </>
    );
}


function SettingsForm(props: ComponentProps<typeof ActionForm>) {
    return <ActionForm {...props} submitClassName="btn btn--primary" inlineFeedback />;
}

function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
    return <header className={styles.sectionHeader}><h2>{title}</h2>{children}</header>;
}

function Person({ name }: { name: string }) {
    return (
        <span className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0]?.toLocaleUpperCase("fr")}</span>
            <strong>{name}</strong>
        </span>
    );
}

function CloseButton({ close }: { close: () => void }) {
    return <button type="button" className="btn btn--secondary mt-3" onClick={close}>Fermer</button>;
}

function UserFields({ user }: { user?: SettingsUser }) {
    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Nom d’utilisateur" name="username" required minLength={3} maxLength={255} defaultValue={user?.username} />
            <TextField label="Adresse e-mail" name="email" type="email" required maxLength={255} defaultValue={user?.email} />
        </div>
    );
}

function userInput(form: FormData) {
    return { username: String(form.get("username")).trim(), email: String(form.get("email")).trim() };
}

function UsersPanel({ users, roles, onSave, onRemove }: {
    users: SettingsUser[]; roles: Role[]; onSave: (user: SettingsUser) => void; onRemove: (id: string) => void;
}) {
    const [creating, setCreating] = useState(false);
    const { confirm } = useApiFeedback();
    const globalRoles = ordered(roles.filter(role => role.adminRole), roleLabel);
    return (
        <section aria-label="Utilisateurs" className="space-y-4">
            <SectionHeader title="Utilisateurs">
                <button className="btn btn--primary" type="button" onClick={() => setCreating(true)}>
                    <Icon name="plus" /> Ajouter un utilisateur
                </button>
            </SectionHeader>
            {users.length === 0 ? <p>Aucun utilisateur.</p> : (
                <div className={styles.tableScroll}>
                    <table className={styles.table}>
                        <thead><tr><th>Utilisateur</th><th>Adresse e-mail</th><th>Rôle global</th><th><span className="sr-only">Actions</span></th></tr></thead>
                        <tbody>{ordered(users, user => user.username).map(user => (
                            <UserRow key={user.id} user={user} roles={globalRoles} onSave={onSave} onRemove={onRemove} />
                        ))}</tbody>
                    </table>
                </div>
            )}
            {creating && (
                <Modal title="Ajouter un utilisateur" dismiss={() => setCreating(false)}>
                    <SettingsForm label="Créer l’utilisateur" action={async form => {
                        onSave(await confirm(createUser({ ...userInput(form), password: String(form.get("password")) })));
                        setCreating(false);
                    }}>
                        <UserFields />
                        <TextField label="Mot de passe initial" name="password" type="password" autoComplete="new-password"
                                   required minLength={12} maxLength={72} aria-describedby="password-length" />
                        <p id="password-length" className={styles.muted}>Au moins 12 caractères, dans la limite de 72 octets.</p>
                    </SettingsForm>
                    <CloseButton close={() => setCreating(false)} />
                </Modal>
            )}
        </section>
    );
}

function UserRow({ user, roles, onSave, onRemove }: {
    user: SettingsUser; roles: Role[]; onSave: (user: SettingsUser) => void; onRemove: (id: string) => void;
}) {
    const menu = useContextMenu();
    const { confirm, succeed } = useApiFeedback();
    const [dialog, setDialog] = useState<"edit" | "delete">();
    const role = roles.find(item => item.id === user.globalRoleId);
    const close = () => setDialog(undefined);
    return (
        <tr onContextMenu={event => {
            if (!(event.target instanceof Element && event.target.closest("dialog"))) menu.onContextMenu(event);
        }}>
            <td><Person name={user.username} /></td>
            <td className={styles.muted}>{user.email}</td>
            <td><span className={styles.pill}>{role ? roleLabel(role) : user.globalRoleId ? "Rôle indisponible" : "Aucun"}</span></td>
            <td>
                <ContextMenu menu={menu} label={`Menu de ${user.username}`}>
                    <button className="workspace-nav" type="button" onClick={() => { menu.close(); setDialog("edit"); }}>
                        <Icon name="edit" /> Modifier l’utilisateur
                    </button>
                    <button className="workspace-nav text-(--danger)" type="button" onClick={() => { menu.close(); setDialog("delete"); }}>
                        <Icon name="trash" /> Supprimer l’utilisateur
                    </button>
                </ContextMenu>
                {dialog === "edit" && (
                    <Modal title={`Modifier ${user.username}`} dismiss={close}>
                        <div className={styles.formStack}>
                            <SettingsForm label="Enregistrer le profil" resetOnSuccess={false} action={async form => {
                                onSave(await confirm(updateUser(user.id, userInput(form))));
                            }}><UserFields user={user} /></SettingsForm>
                            <SettingsForm label="Enregistrer le rôle global" resetOnSuccess={false} action={async form => {
                                const roleId = String(form.get("roleId")) || null;
                                await saveGlobalRole(user.id, roleId);
                                onSave({ ...user, globalRoleId: roleId });
                            }}>
                                <label className="block space-y-1">
                                    <span>Rôle global</span>
                                    <select className={input} name="roleId" defaultValue={user.globalRoleId ?? ""}>
                                        <option value="">Aucun rôle global</option>
                                        {roles.map(item => <option key={item.id} value={item.id}>{roleLabel(item)}</option>)}
                                    </select>
                                </label>
                            </SettingsForm>
                        </div>
                        <CloseButton close={close} />
                    </Modal>
                )}
                {dialog === "delete" && (
                    <Modal title="Supprimer l’utilisateur" dismiss={close}>
                        <ActionForm label="Confirmer la suppression" submitClassName="btn btn--danger" inlineFeedback
                                    action={async () => {
                                        await deleteUser(user.id);
                                        onRemove(user.id);
                                        succeed("Utilisateur supprimé.");
                                    }}>
                            <p>Supprimer le compte de {user.username} ?</p>
                        </ActionForm>
                        <CloseButton close={close} />
                    </Modal>
                )}
            </td>
        </tr>
    );
}

function PermissionMatrix({ role, permissions }: { role?: Role; permissions: Permission[] }) {
    const groups = new Map<string, Map<string, Permission>>();
    const other: Permission[] = [];
    for (const permission of permissions) {
        const operation = permission.key.split(".")[2] ?? "";
        const separator = operation.indexOf("_");
        const action = operation.slice(0, separator);
        const resource = permissionTargets.get(operation.slice(separator + 1));
        if (!resource || !permissionActions.has(action)) {
            other.push(permission);
            continue;
        }
        const entries = groups.get(resource) ?? new Map<string, Permission>();
        if (entries.has(action)) {
            other.push(permission);
        } else {
            entries.set(action, permission);
            groups.set(resource, entries);
        }
    }
    const columns = [...permissionActions].filter(([action]) => [...groups.values()].some(entries => entries.has(action)));
    function checkbox(permission: Permission) {
        return <input type="checkbox" name="permissions" aria-label={permissionLabel(permission.key)}
                      value={permission.id} defaultChecked={role?.permissionIds.includes(permission.id)}
                      disabled={role?.protectedRole} />;
    }
    return (
        <fieldset className="space-y-2">
            <legend>Permissions</legend>
            {!!groups.size && (
                <div className={styles.tableScroll}>
                    <table className={styles.table}>
                        <thead><tr><th>Ressource</th>{columns.map(([action, label]) => <th key={action}>{label}</th>)}</tr></thead>
                        <tbody>{[...groups].sort(([a],[b]) => a.localeCompare(b, "fr")).map(([resource, entries]) => (
                            <tr key={resource}>
                                <th scope="row">{resource.replace(/^les /, "").replace(/^./u, letter => letter.toLocaleUpperCase("fr"))}</th>
                                {columns.map(([action]) => {
                                    const permission = entries.get(action);
                                    return <td key={action}>{permission ? checkbox(permission) : <span aria-hidden="true">–</span>}</td>;
                                })}
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
            {other.map(permission => <label key={permission.id} className="flex items-center gap-2">
                {checkbox(permission)} {permissionLabel(permission.key)}
            </label>)}
            {!permissions.length && <p>Aucune permission disponible.</p>}
        </fieldset>
    );
}

function RoleForm({ role, permissions, onSave }: {
    role?: Role; permissions: Permission[]; onSave: (role: Role) => void;
}) {
    return (
        <SettingsForm label={role ? "Enregistrer le rôle" : "Créer le rôle"} resetOnSuccess={!role} action={async form => {
            const name = String(form.get("name")).trim();
            if (!name) throw new Error("Saisissez un nom de rôle.");
            onSave(await saveRole({
                name,
                adminRole: role?.adminRole ?? form.get("scope") === "global",
                permissionIds: form.getAll("permissions").map(String),
            }, role?.id));
        }}>
            <TextField label="Nom du rôle" name="name" required maxLength={255} readOnly={role?.fixedName} defaultValue={role?.name} />
            <label className="block space-y-1">
                <span>Portée</span>
                <select className={input} name="scope" disabled={!!role} defaultValue={role?.adminRole ? "global" : "project"}>
                    <option value="project">Projet</option>
                    <option value="global">Administration globale</option>
                </select>
            </label>
            <PermissionMatrix role={role} permissions={permissions} />
        </SettingsForm>
    );
}

function RoleTile({ role, onOpen }: { role: Role; onOpen: () => void }) {
    const menu = useContextMenu();
    return (
        <li>
            <button type="button" className={styles.roleTile} onClick={onOpen} onContextMenu={menu.onContextMenu}>
                <span className={styles.pill}>{role.adminRole ? "Global" : "Projet"}</span>
                <strong>{roleLabel(role)}</strong>
                <span className={styles.muted}>{role.protectedRole ? "Rôle protégé" : "Configurer les permissions"}</span>
            </button>
            <ContextMenu menu={menu} label={`Menu du rôle ${roleLabel(role)}`} trigger={false}>
                <button type="button" className="workspace-nav" onClick={() => { menu.close(); onOpen(); }}>
                    <Icon name={role.protectedRole ? "file" : "edit"} />
                    {role.protectedRole ? "Consulter les permissions" : "Modifier le rôle"}
                </button>
            </ContextMenu>
        </li>
    );
}

function RolesPanel({ roles, permissions, onSave }: {
    roles: Role[]; permissions: Permission[]; onSave: (role: Role) => void;
}) {
    const [selection, setSelection] = useState<string>();
    const role = roles.find(item => item.id === selection);
    const close = () => setSelection(undefined);
    return (
        <section aria-label="Rôles" className="space-y-4">
            <SectionHeader title="Rôles et permissions">
                <button className="btn btn--primary" type="button" onClick={() => setSelection("create")}><Icon name="plus" /> Créer un rôle</button>
            </SectionHeader>
            {roles.length ? <ul className={styles.roles}>
                {ordered(roles, roleLabel).map(item => <RoleTile key={item.id} role={item} onOpen={() => setSelection(item.id)} />)}
            </ul> : <p>Aucun rôle.</p>}
            {(selection === "create" || role) && (
                <Modal title={role ? roleLabel(role) : "Créer un rôle"} dismiss={close}>
                    {role?.protectedRole ? <PermissionMatrix role={role} permissions={permissions} />
                        : <RoleForm role={role} permissions={permissions} onSave={saved => {
                            onSave(saved);
                            if (!role) close();
                        }} />}
                    <CloseButton close={close} />
                </Modal>
            )}
        </section>
    );
}

function ProjectsPanel({ projects, users, roles }: { projects: ProjectOption[]; users: SettingsUser[]; roles: Role[] }) {
    const [selection, setSelection] = useState<string>();
    const sortedProjects = ordered(projects, project => project.name);
    const projectId = selection ?? sortedProjects[0]?.uuid;
    if (!projectId) return <p>Aucun projet à configurer.</p>;
    return (
        <section aria-label="Membres des projets" className="space-y-4">
            <label className="block max-w-md space-y-1">
                <span>Projet</span>
                <select className={input} value={projectId} onChange={event => setSelection(event.target.value)}>
                    {sortedProjects.map(project => <option key={project.uuid} value={project.uuid}>{project.name}</option>)}
                </select>
            </label>
            <MembersPanel key={projectId} projectId={projectId} users={users} roles={ordered(roles, roleLabel)} />
        </section>
    );
}

function MembersPanel({ projectId, users, roles }: { projectId: string; users: SettingsUser[]; roles: Role[] }) {
    const [members, setMembers] = useState<Member[]>();
    const [creating, setCreating] = useState(false);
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

    if (error) return <p role="alert" className="field-error">{error}</p>;
    if (!members) return <p role="status">Chargement des membres…</p>;
    const availableUsers = ordered(users.filter(user => !members.some(member => member.userId === user.id)), user => user.username);
    return (
        <>
            <SectionHeader title="Membres du projet">
                {availableUsers.length > 0 && roles.length > 0 && (
                    <button className="btn btn--primary" type="button" onClick={() => setCreating(true)}>
                        <Icon name="plus" /> Ajouter un membre
                    </button>
                )}
            </SectionHeader>
            {members.length ? (
                <div className={styles.tableScroll}>
                    <table className={styles.table}>
                        <thead><tr><th>Membre</th><th>Rôle dans le projet</th><th><span className="sr-only">Actions</span></th></tr></thead>
                        <tbody>{ordered(members, member => member.username).map(member => (
                            <MemberRow key={member.userId} projectId={projectId} member={member} roles={roles}
                                       onSave={updated => setMembers(items => items?.map(item => item.userId === updated.userId ? updated : item))}
                                       onRemove={() => setMembers(items => items?.filter(item => item.userId !== member.userId))} />
                        ))}</tbody>
                    </table>
                </div>
            ) : <p>Aucun membre dans ce projet.</p>}
            {creating && (
                <Modal title="Ajouter un membre" dismiss={() => setCreating(false)}>
                    <SettingsForm label="Ajouter au projet" action={async form => {
                        const member = await saveMember(projectId, String(form.get("userId")), String(form.get("roleId")));
                        setMembers(items => [...(items ?? []).filter(item => item.userId !== member.userId), member]);
                        setCreating(false);
                        succeed("Membre ajouté au projet.");
                    }}>
                        <label className="block space-y-1">
                            <span>Utilisateur</span>
                            <select name="userId" className={input} required defaultValue="">
                                <option value="">Choisir un utilisateur</option>
                                {availableUsers.map(user => <option key={user.id} value={user.id}>{user.username} · {user.email}</option>)}
                            </select>
                        </label>
                        <label className="block space-y-1">
                            <span>Rôle dans le projet</span>
                            <MemberRoleSelect roles={roles} />
                        </label>
                    </SettingsForm>
                    <CloseButton close={() => setCreating(false)} />
                </Modal>
            )}
        </>
    );
}

function MemberRoleSelect({ roles, roleId = "", label }: { roles: Role[]; roleId?: string; label?: string }) {
    return (
        <select className={input} name="roleId" required defaultValue={roleId} aria-label={label}>
            <option value="">Choisir un rôle</option>
            {roles.map(role => <option key={role.id} value={role.id}>{roleLabel(role)}</option>)}
        </select>
    );
}

function MemberRow({ projectId, member, roles, onSave, onRemove }: {
    projectId: string; member: Member; roles: Role[]; onSave: (member: Member) => void; onRemove: () => void;
}) {
    const menu = useContextMenu();
    const { succeed, fail } = useApiFeedback();
    const [pending, setPending] = useState(false);
    const [removing, setRemoving] = useState(false);
    return (
        <tr onContextMenu={event => {
            if (!(event.target instanceof Element && event.target.closest("dialog"))) menu.onContextMenu(event);
        }}>
            <td>
                <Person name={member.username} />
                <p className={styles.muted}>{member.email}</p>
            </td>
            <td>
                <form method="post" className={styles.roleEditor} onSubmit={async event => {
                    event.preventDefault();
                    if (pending) return;
                    const roleId = String(new FormData(event.currentTarget).get("roleId"));
                    if (roleId === member.roleId) return;
                    setPending(true);
                    try {
                        onSave(await saveMember(projectId, member.userId, roleId));
                        succeed("Rôle du membre enregistré.");
                    } catch (error) {
                        fail(error);
                    } finally {
                        setPending(false);
                    }
                }}>
                    <MemberRoleSelect roles={roles} roleId={member.roleId} label={`Rôle de ${member.username}`} />
                    <button type="submit" className="btn btn--secondary" disabled={pending}>
                        {pending ? "En cours…" : "Enregistrer"}
                    </button>
                </form>
            </td>
            <td>
                <ContextMenu menu={menu} label={`Menu de ${member.username}`}>
                    <button type="button" className="workspace-nav text-(--danger)" disabled={pending}
                            onClick={() => { menu.close(); setRemoving(true); }}>
                        <Icon name="trash" /> Retirer du projet
                    </button>
                </ContextMenu>
                {removing && (
                    <Modal title="Retirer le membre" dismiss={() => setRemoving(false)}>
                        <ActionForm label="Confirmer le retrait" submitClassName="btn btn--danger" inlineFeedback action={async () => {
                            await removeMember(projectId, member.userId);
                            onRemove();
                            succeed("Membre retiré du projet.");
                        }}><p>Retirer {member.username} de ce projet ?</p></ActionForm>
                        <CloseButton close={() => setRemoving(false)} />
                    </Modal>
                )}
            </td>
        </tr>
    );
}
