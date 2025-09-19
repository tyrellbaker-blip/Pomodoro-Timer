import { describe, it, expect, beforeEach, vi } from 'vitest'
import { clamp, mmss, loadState, saveState } from '../utils'

describe('clamp', () => {
    it('should return the number when it is within the range', () => {
        expect(clamp(5, 1, 10)).toBe(5)
        expect(clamp(1, 1, 10)).toBe(1)
        expect(clamp(10, 1, 10)).toBe(10)
    })

    it('should return the minimum when the number is below the range', () => {
        expect(clamp(-5, 1, 10)).toBe(1)
        expect(clamp(0, 1, 10)).toBe(1)
    })

    it('should return the maximum when the number is above the range', () => {
        expect(clamp(15, 1, 10)).toBe(10)
        expect(clamp(100, 1, 10)).toBe(10)
    })

    it('should handle negative ranges', () => {
        expect(clamp(-5, -10, -1)).toBe(-5)
        expect(clamp(-15, -10, -1)).toBe(-10)
        expect(clamp(0, -10, -1)).toBe(-1)
    })
})

describe('mmss', () => {
    it('should format milliseconds to MM:SS format', () => {
        expect(mmss(0)).toBe('00:00')
        expect(mmss(1000)).toBe('00:01')
        expect(mmss(60000)).toBe('01:00')
        expect(mmss(90000)).toBe('01:30')
        expect(mmss(3661000)).toBe('61:01')
    })

    it('should handle negative values by returning 00:00', () => {
        expect(mmss(-1000)).toBe('00:00')
        expect(mmss(-60000)).toBe('00:00')
    })

    it('should round to nearest second', () => {
        expect(mmss(1500)).toBe('00:02')
        expect(mmss(1400)).toBe('00:01')
        expect(mmss(500)).toBe('00:01')
        expect(mmss(499)).toBe('00:00')
    })

    it('should handle large values', () => {
        expect(mmss(3600000)).toBe('60:00')
        expect(mmss(7200000)).toBe('120:00')
    })
})

describe('localStorage functions', () => {
    let mockLocalStorage: Storage

    beforeEach(() => {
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
    })

    describe('loadState', () => {
        it('should return parsed state when localStorage has valid data', () => {
            const testData = { count: 5, timer: { mode: 'work' } }
            vi.mocked(mockLocalStorage.getItem).mockReturnValue(JSON.stringify(testData))

            const result = loadState('test-key')
            
            expect(mockLocalStorage.getItem).toHaveBeenCalledWith('test-key')
            expect(result).toEqual(testData)
        })

        it('should return null when localStorage is empty', () => {
            vi.mocked(mockLocalStorage.getItem).mockReturnValue(null)

            const result = loadState('test-key')
            
            expect(result).toBeNull()
        })

        it('should return null when localStorage has invalid JSON', () => {
            vi.mocked(mockLocalStorage.getItem).mockReturnValue('invalid json')

            const result = loadState('test-key')
            
            expect(result).toBeNull()
        })

        it('should return null when localStorage throws an error', () => {
            vi.mocked(mockLocalStorage.getItem).mockImplementation(() => {
                throw new Error('Storage error')
            })

            const result = loadState('test-key')
            
            expect(result).toBeNull()
        })
    })

    describe('saveState', () => {
        it('should save state to localStorage', () => {
            const testData = { count: 5, timer: { mode: 'work' } }

            saveState('test-key', testData)

            expect(mockLocalStorage.setItem).toHaveBeenCalledWith('test-key', JSON.stringify(testData))
        })

        it('should handle localStorage errors gracefully', () => {
            vi.mocked(mockLocalStorage.setItem).mockImplementation(() => {
                throw new Error('Quota exceeded')
            })

            expect(() => saveState('test-key', { test: 'data' })).not.toThrow()
        })
    })
})