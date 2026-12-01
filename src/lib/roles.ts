// The two roles. Stored as plain strings in user.role (that's how the Better Auth admin plugin
// keeps them). "user" is the plugin's default name; in the UI it's called "Worker".
export const ROLES = {
  WORKER: "user",
  ADMIN: "admin",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  user: "Worker",
  admin: "Admin",
};

// Anything that isn't exactly "admin" (including a missing role) is treated as a worker.
export function isAdmin(role: string | null | undefined): boolean {
  return role === ROLES.ADMIN;
}
