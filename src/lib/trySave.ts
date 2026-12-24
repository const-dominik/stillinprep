import { ServerActionResponse } from "./types/backend-types";

/**
 * Runs a server action that saves something. Returns what the user can do
 * about it when that didn't work, or null.
 */
export const trySave = async (
    action: () => ServerActionResponse<unknown>
): Promise<string | null> => {
    const response = await action().catch(() => null);

    if (!response) return "Check your connection, then try again.";
    if (response.success) return null;
    return response.error === "Unauthorized"
        ? "You're logged out. Log in again in another tab, then try again."
        : "Try again in a minute.";
};
