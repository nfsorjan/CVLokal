export function safeURL(value: string) {
    if (!value) {
        return "";
    }
    try {
        const url = new URL(value.includes(":") ? value : "https://" + value);
        return ["https:", "http:"].includes(url.protocol) &&
            !!url.hostname &&
            !/\s/.test(value) &&
            !url.username &&
            !url.password
            ? url.href
            : "";
    } catch {
        return "";
    }
}
