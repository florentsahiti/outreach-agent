import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Browser-side helper for calling /api/auth/* (sign in, sign out).
// No baseURL needed: the API lives on the same domain as the app.
// adminClient() mirrors the server's admin plugin, so `user.role` is typed on the client too.
export const authClient = createAuthClient({ plugins: [adminClient()] });
