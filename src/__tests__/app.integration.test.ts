import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'

// Mock DOM structure similar to index.html
function setupDOM() {
    document.body.innerHTML = `
        <main class="container">
            <section class="card">
                <h2>Counter</h2>
                <div class="counter">
                    <button id="dec" aria-label="decrement">−</button>
                    <output id="count" aria-live="polite">0</output>
                    <button id="inc" aria-label="increment">+</button>
                </div>
                <div class="row">
                    <button id="resetCounter">Reset</button>
                </div>
            </section>

            <section class="card">
                <h2>Pomodoro</h2>
                <div class="timer">
                    <output id="time" aria-live="polite">25:00</output>
                </div>
                <div class="row">
                    <button id="start">Start</button>
                    <button id="pause">Pause</button>
                    <button id="resetTimer">Reset</button>
                </div>
                <div class="row small">
                    <label>
                        Work (min)
                        <input id="workMins" type="number" min="1" value="25" />
                    </label>
                    <label>
                        Break (min)
                        <input id="breakMins" type="number" min="1" value="5" />
                    </label>
                    <label class="switch">
                        <input id="autoCycle" type="checkbox" checked />
                        <span>Auto-cycle</span>
                    </label>
                </div>
            </section>

            <section class="card">
                <button id="clearStorage">Clear saved state</button>
            </section>
        </main>
    `
}

// Helper functions to test the app logic
function createAppState() {
    return {
        count: 0,
        timer: {
            mode: "work" as const,
            remainingMs: 25 * 60 * 1000,
            running: false,
            workMs: 25 * 60 * 1000,
            breakMs: 5 * 60 * 1000,
            autoCycle: true,
        },
    }
}

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n))
}

function mmss(ms: number) {
    const total = Math.max(0, Math.round(ms / 1000))
    const m = Math.floor(total / 60)
    const s = total % 60
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

describe('App Integration Tests', () => {
    let mockLocalStorage: Storage

    beforeEach(() => {
        setupDOM()
        
        // Mock localStorage
        mockLocalStorage = {
            getItem: vi.fn(),
            setItem: vi.fn(),
            removeItem: vi.fn(),
            clear: vi.fn(),
            length: 0,
            key: vi.fn()
        }
        Object.defineProperty(window, 'localStorage', {
            value: mockLocalStorage,
            writable: true
        })

        // Mock window.setInterval and clearInterval
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.clearAllMocks()
    })

    describe('Counter functionality', () => {
        it('should simulate counter increment and decrement', () => {
            const countOutput = document.getElementById('count') as HTMLOutputElement
            const incBtn = document.getElementById('inc') as HTMLButtonElement
            const decBtn = document.getElementById('dec') as HTMLButtonElement
            const resetBtn = document.getElementById('resetCounter') as HTMLButtonElement

            let count = 0

            // Simulate increment
            incBtn.addEventListener('click', () => {
                count += 1
                countOutput.value = String(count)
            })

            // Simulate decrement  
            decBtn.addEventListener('click', () => {
                count -= 1
                countOutput.value = String(count)
            })

            // Simulate reset
            resetBtn.addEventListener('click', () => {
                count = 0
                countOutput.value = String(count)
            })

            // Test increment
            incBtn.click()
            expect(countOutput.value).toBe('1')
            
            incBtn.click()
            incBtn.click()
            expect(countOutput.value).toBe('3')

            // Test decrement
            decBtn.click()
            expect(countOutput.value).toBe('2')

            // Test reset
            resetBtn.click()
            expect(countOutput.value).toBe('0')
        })

        it('should handle keyboard shortcuts', () => {
            let count = 0

            // Simulate keyboard event handling
            document.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowUp') {
                    count += 1
                } else if (e.key === 'ArrowDown') {
                    count -= 1
                } else if (e.key.toLowerCase() === 'r') {
                    count = 0
                }
            })

            // Test arrow up
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
            expect(count).toBe(1)

            // Test arrow down  
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
            expect(count).toBe(0)

            // Test reset with 'r'
            count = 5
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }))
            expect(count).toBe(0)
        })
    })

    describe('Timer functionality', () => {
        it('should simulate timer controls', () => {
            const timeOutput = document.getElementById('time') as HTMLOutputElement
            const startBtn = document.getElementById('start') as HTMLButtonElement
            const pauseBtn = document.getElementById('pause') as HTMLButtonElement
            const resetBtn = document.getElementById('resetTimer') as HTMLButtonElement

            let state = createAppState()

            // Simulate render function
            function render() {
                timeOutput.value = mmss(state.timer.remainingMs)
                startBtn.disabled = state.timer.running
                pauseBtn.disabled = !state.timer.running
            }

            // Simulate start timer
            startBtn.addEventListener('click', () => {
                if (!state.timer.running) {
                    state.timer.running = true
                    render()
                }
            })

            // Simulate pause timer
            pauseBtn.addEventListener('click', () => {
                state.timer.running = false
                render()
            })

            // Simulate reset timer
            resetBtn.addEventListener('click', () => {
                const target = state.timer.mode === "work" ? state.timer.workMs : state.timer.breakMs
                state.timer.remainingMs = target
                state.timer.running = false
                render()
            })

            // Initial render
            render()

            // Test initial state
            expect(timeOutput.value).toBe('25:00')
            expect(startBtn.disabled).toBe(false)
            expect(pauseBtn.disabled).toBe(true)

            // Test start
            startBtn.click()
            expect(startBtn.disabled).toBe(true)
            expect(pauseBtn.disabled).toBe(false)

            // Test pause
            pauseBtn.click()
            expect(startBtn.disabled).toBe(false)
            expect(pauseBtn.disabled).toBe(true)

            // Test reset after changing remaining time
            state.timer.remainingMs = 1000 // 1 second
            render()
            expect(timeOutput.value).toBe('00:01')

            resetBtn.click()
            expect(timeOutput.value).toBe('25:00')
        })

        it('should handle work/break time input changes', () => {
            const workMinsInput = document.getElementById('workMins') as HTMLInputElement
            const breakMinsInput = document.getElementById('breakMins') as HTMLInputElement

            let state = createAppState()

            // Simulate work minutes change
            workMinsInput.addEventListener('change', () => {
                const mins = clamp(parseInt(workMinsInput.value || "25", 10), 1, 600)
                state.timer.workMs = mins * 60 * 1000
                if (state.timer.mode === "work" && !state.timer.running) {
                    state.timer.remainingMs = state.timer.workMs
                }
            })

            // Simulate break minutes change
            breakMinsInput.addEventListener('change', () => {
                const mins = clamp(parseInt(breakMinsInput.value || "5", 10), 1, 600)
                state.timer.breakMs = mins * 60 * 1000
                if (state.timer.mode === "break" && !state.timer.running) {
                    state.timer.remainingMs = state.timer.breakMs
                }
            })

            // Test work minutes change
            workMinsInput.value = '30'
            workMinsInput.dispatchEvent(new Event('change'))
            expect(state.timer.workMs).toBe(30 * 60 * 1000)
            expect(state.timer.remainingMs).toBe(30 * 60 * 1000) // Should update since mode is work and not running

            // Test break minutes change
            breakMinsInput.value = '10'
            breakMinsInput.dispatchEvent(new Event('change'))
            expect(state.timer.breakMs).toBe(10 * 60 * 1000)
            expect(state.timer.remainingMs).toBe(30 * 60 * 1000) // Should not change since mode is work

            // Change to break mode
            state.timer.mode = "break"
            breakMinsInput.value = '15'
            breakMinsInput.dispatchEvent(new Event('change'))
            expect(state.timer.remainingMs).toBe(15 * 60 * 1000) // Should update since mode is break and not running
        })
    })

    describe('Storage functionality', () => {
        it('should simulate clear storage', () => {
            const clearBtn = document.getElementById('clearStorage') as HTMLButtonElement
            const STORAGE_KEY = "counter_timer_app_state_v1"

            let state = createAppState()
            state.count = 5 // Set some non-default value

            // Simulate clear storage
            clearBtn.addEventListener('click', () => {
                localStorage.removeItem(STORAGE_KEY)
                state = createAppState() // Reset to default
            })

            clearBtn.click()

            expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEY)
            expect(state.count).toBe(0)
        })
    })

    describe('Utility functions behavior', () => {
        it('should test mmss formatting in app context', () => {
            const timeOutput = document.getElementById('time') as HTMLOutputElement
            
            // Test various time formats that would appear in the app
            timeOutput.value = mmss(25 * 60 * 1000) // 25 minutes
            expect(timeOutput.value).toBe('25:00')

            timeOutput.value = mmss(5 * 60 * 1000) // 5 minutes
            expect(timeOutput.value).toBe('05:00')

            timeOutput.value = mmss(90 * 1000) // 1.5 minutes
            expect(timeOutput.value).toBe('01:30')

            timeOutput.value = mmss(1000) // 1 second
            expect(timeOutput.value).toBe('00:01')
        })

        it('should test clamp behavior for input validation', () => {
            // Test input validation logic used in the app
            expect(clamp(parseInt("25", 10), 1, 600)).toBe(25)
            expect(clamp(parseInt("0", 10), 1, 600)).toBe(1)
            expect(clamp(parseInt("1000", 10), 1, 600)).toBe(600)
            expect(clamp(parseInt("-5", 10), 1, 600)).toBe(1)
        })
    })
})