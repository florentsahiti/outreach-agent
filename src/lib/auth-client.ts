import { createAuthClient } from "better-auth/react";

// Browser-side helper for calling /api/auth/* (sign in, sign up, sign out).
// No baseURL needed: the API lives on the same domain as the app.
export const authClient = createAuthClient();
