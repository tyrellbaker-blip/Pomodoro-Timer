export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const mmss = (ms: number) => {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export function loadState<T>(storageKey: string): T | null {
    try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        return JSON.parse(raw) as T;
    } catch {
        return null;
    }
}

export function saveState<T>(storageKey: string, state: T): void {
    try {
        localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
        // ignore quota errors etc.
    }
}