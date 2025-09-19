type AppState = {
    count: number;
    timer: {
        mode: "work" | "break";
        remainingMs: number;
        running: boolean;
        workMs: number;
        breakMs: number;
        autoCycle: boolean;
    };
};

const STORAGE_KEY = "counter_timer_app_state_v1";

// ---------- Utilities ----------
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

const mmss = (ms: number) => {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

function loadState(): AppState | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as AppState;

        // basic guards
        if (!parsed || typeof parsed.count !== "number") return null;
        return parsed;
    } catch {
        return null;
    }
}

function saveState(state: AppState) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // ignore quota errors etc.
    }
}

// ---------- State ----------
const DEFAULT_WORK_MS = 25 * 60 * 1000;
const DEFAULT_BREAK_MS = 5 * 60 * 1000;

let state: AppState =
    loadState() ?? {
        count: 0,
        timer: {
            mode: "work",
            remainingMs: DEFAULT_WORK_MS,
            running: false,
            workMs: DEFAULT_WORK_MS,
            breakMs: DEFAULT_BREAK_MS,
            autoCycle: true,
        },
    };

// ---------- DOM ----------
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const countOut = $("#count") as HTMLOutputElement;
const decBtn = $("#dec") as HTMLButtonElement;
const incBtn = $("#inc") as HTMLButtonElement;
const resetCounterBtn = $("#resetCounter") as HTMLButtonElement;

const timeOut = $("#time") as HTMLOutputElement;
const startBtn = $("#start") as HTMLButtonElement;
const pauseBtn = $("#pause") as HTMLButtonElement;
const resetTimerBtn = $("#resetTimer") as HTMLButtonElement;

const workMinsInput = $("#workMins") as HTMLInputElement;
const breakMinsInput = $("#breakMins") as HTMLInputElement;
const autoCycleInput = $("#autoCycle") as HTMLInputElement;

const clearStorageBtn = $("#clearStorage") as HTMLButtonElement;

// ---------- Render ----------
function render() {
    countOut.value = String(state.count);
    timeOut.value = mmss(state.timer.remainingMs);
    workMinsInput.value = String(Math.round(state.timer.workMs / 60000));
    breakMinsInput.value = String(Math.round(state.timer.breakMs / 60000));
    autoCycleInput.checked = state.timer.autoCycle;

    startBtn.disabled = state.timer.running;
    pauseBtn.disabled = !state.timer.running;
}

// ---------- Counter actions ----------
function increment(by = 1) {
    state.count += by;
    saveState(state);
    render();
}

function decrement(by = 1) {
    state.count -= by;
    saveState(state);
    render();
}

function resetCounter() {
    state.count = 0;
    saveState(state);
    render();
}

// ---------- Timer engine with drift correction ----------
let intervalId: number | null = null;
let lastTick = 0;

function tick() {
    const now = Date.now();
    const delta = Math.max(0, now - lastTick);
    lastTick = now;

    state.timer.remainingMs -= delta;
    if (state.timer.remainingMs <= 0) {
        state.timer.remainingMs = 0;
        stopTimer();

        // Beep (non-blocking). If blocked by browser, it just does nothing.
        void notifyEnd(state.timer.mode);

        if (state.timer.autoCycle) {
            switchMode(state.timer.mode === "work" ? "break" : "work");
            startTimer();
        }
    }

    saveState(state);
    render();
}

function startTimer() {
    if (state.timer.running) return;
    state.timer.running = true;
    lastTick = Date.now();
    // 250ms gives smoother UI while correcting drift
    intervalId = window.setInterval(tick, 250);
    saveState(state);
    render();
}

function stopTimer() {
    state.timer.running = false;
    if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
    }
    saveState(state);
    render();
}

function resetTimer() {
    const target = state.timer.mode === "work" ? state.timer.workMs : state.timer.breakMs;
    state.timer.remainingMs = target;
    stopTimer();
    saveState(state);
    render();
}

function switchMode(mode: "work" | "break") {
    state.timer.mode = mode;
    state.timer.remainingMs = mode === "work" ? state.timer.workMs : state.timer.breakMs;
    saveState(state);
    render();
}

// ---------- Notifications ----------
async function notifyEnd(mode: "work" | "break") {
    try {
        if ("Notification" in window) {
            if (Notification.permission === "default") {
                await Notification.requestPermission();
            }
            if (Notification.permission === "granted") {
                new Notification(mode === "work" ? "Work session done!" : "Break finished!");
            }
        }
        // tiny beep
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = mode === "work" ? 660 : 440;
        o.connect(g);
        g.connect(ctx.destination);
        g.gain.value = 0.05;
        o.start();
        setTimeout(() => { o.stop(); ctx.close(); }, 300);
    } catch {
        // ignore
    }
}

// ---------- Wire up ----------
incBtn.addEventListener("click", () => increment(1));
decBtn.addEventListener("click", () => decrement(1));
resetCounterBtn.addEventListener("click", resetCounter);

startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", stopTimer);
resetTimerBtn.addEventListener("click", resetTimer);

workMinsInput.addEventListener("change", () => {
    const mins = clamp(parseInt(workMinsInput.value || "25", 10), 1, 600);
    state.timer.workMs = mins * 60 * 1000;
    if (state.timer.mode === "work" && !state.timer.running) {
        state.timer.remainingMs = state.timer.workMs;
    }
    saveState(state);
    render();
});

breakMinsInput.addEventListener("change", () => {
    const mins = clamp(parseInt(breakMinsInput.value || "5", 10), 1, 600);
    state.timer.breakMs = mins * 60 * 1000;
    if (state.timer.mode === "break" && !state.timer.running) {
        state.timer.remainingMs = state.timer.breakMs;
    }
    saveState(state);
    render();
});

autoCycleInput.addEventListener("change", () => {
    state.timer.autoCycle = autoCycleInput.checked;
    saveState(state);
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") { increment(1); }
    else if (e.key === "ArrowDown") { decrement(1); }
    else if (e.key === " ") {
        e.preventDefault();
        state.timer.running ? stopTimer() : startTimer();
    } else if (e.key.toLowerCase() === "r") {
        resetCounter();
    } else if (e.key.toLowerCase() === "t") {
        resetTimer();
    }
});

// Clear storage
clearStorageBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = {
        count: 0,
        timer: {
            mode: "work",
            remainingMs: DEFAULT_WORK_MS,
            running: false,
            workMs: DEFAULT_WORK_MS,
            breakMs: DEFAULT_BREAK_MS,
            autoCycle: true,
        },
    };
    stopTimer();
    render();
});

// Initial paint
render();
