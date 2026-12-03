// The editor can still run when a browser blocks preference storage.
const memory = new Map<string, string>();
export const preferences = {
    getItem(key: string) {
        try {
            return localStorage.getItem(key) ?? memory.get(key) ?? null;
        } catch {
            return memory.get(key) ?? null;
        }
    },
    setItem(key: string, value: string) {
        memory.set(key, value);
        try {
            localStorage.setItem(key, value);
        } catch {
            /* Keep the preference for this session. */
        }
    },
    removeItem(key: string) {
        memory.delete(key);
        try {
            localStorage.removeItem(key);
        } catch {
            /* The session value has already been removed. */
        }
    },
};
