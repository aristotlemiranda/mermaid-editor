import { randomUUID } from "node:crypto";
import { WorkspaceError } from "./workspace-store.js";

export const permissionLabels = Object.freeze({
  deleteDraft: "Delete drafts",
  deleteSaved: "Delete saved files",
  viewAudit: "View audit logs",
  addUser: "Add users",
  deleteUser: "Delete users",
});

const permissionKeys = Object.keys(permissionLabels);
const defaultGroup = { id: "default", name: "Default access", permissions: ["deleteDraft"] };
const memberships = (user) => user.groupIds ?? [defaultGroup.id];

export function createGroups(data, persist) {
  const groups = () => data.groups ?? [defaultGroup];
  const withMembers = (group) => ({
    ...group,
    members: data.users
      .filter((user) => memberships(user).includes(group.id))
      .map(({ username }) => username)
      .sort(),
  });

  function getGroup(id) {
    const group = groups().find((entry) => entry.id === id);
    if (!group) throw new WorkspaceError(404, "NOT_FOUND", "That group does not exist.");
    return group;
  }

  return {
    list: () => groups().map(withMembers),
    canAssignDefault(granted) {
      return getGroup(defaultGroup.id).permissions.every((key) => granted.includes(key));
    },
    permissions(identity, user) {
      if (identity.role === "admin") return permissionKeys;
      const granted = new Set(groups()
        .filter(({ id }) => memberships(user).includes(id))
        .flatMap(({ permissions }) => permissions));
      return permissionKeys.filter((key) => granted.has(key));
    },
    save(id, input) {
      const previous = id === undefined ? null : getGroup(id);
      const name = id === defaultGroup.id
        ? defaultGroup.name
        : typeof input.name === "string" ? input.name.trim() : "";
      if (!name || name.length > 60 || /[\u0000-\u001f\u007f]/.test(name))
        throw new WorkspaceError(400, "INVALID_GROUP_NAME", "Use a group name of 1 to 60 characters on one line.");
      if (groups().some((group) => group.id !== id && group.name.toLowerCase() === name.toLowerCase()))
        throw new WorkspaceError(409, "GROUP_EXISTS", "That group name is already in use.");
      const { permissions, members } = input;
      if (!Array.isArray(permissions) || permissions.some((key) => !permissionKeys.includes(key)))
        throw new WorkspaceError(400, "INVALID_PERMISSIONS", "Select supported permissions.");
      const usernames = new Set(data.users.map(({ username }) => username));
      if (!Array.isArray(members) || members.some((username) => !usernames.has(username)))
        throw new WorkspaceError(400, "INVALID_GROUP_MEMBERS", "Select existing users.");

      const group = {
        id: id ?? randomUUID(),
        name,
        permissions: permissionKeys.filter((key) => permissions.includes(key)),
      };
      const selected = new Set(members);
      const users = data.users.map((user) => {
        const groupIds = memberships(user);
        const include = selected.has(user.username);
        if (include === groupIds.includes(group.id)) return user;
        return { ...user, groupIds: include ? [...groupIds, group.id] : groupIds.filter((key) => key !== group.id) };
      });
      const updated = previous
        ? groups().map((entry) => entry.id === id ? group : entry)
        : [...groups(), group];
      persist({ groups: updated, users });
      return withMembers(group);
    },
    remove(id) {
      const group = getGroup(id);
      if (id === defaultGroup.id)
        throw new WorkspaceError(400, "DEFAULT_GROUP", "The default group can be edited.");
      const users = data.users.map((user) => memberships(user).includes(id)
        ? { ...user, groupIds: memberships(user).filter((key) => key !== id) }
        : user);
      persist({ groups: groups().filter((entry) => entry.id !== id), users });
      return group;
    },
  };
}
