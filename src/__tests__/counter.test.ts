import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setupCounter } from '../counter'

describe('setupCounter', () => {
    let button: HTMLButtonElement

    beforeEach(() => {
        button = document.createElement('button')
        document.body.appendChild(button)
    })

    it('should initialize counter with count 0', () => {
        setupCounter(button)
        expect(button.innerHTML).toBe('count is 0')
    })

    it('should increment counter when button is clicked', () => {
        setupCounter(button)
        
        button.click()
        expect(button.innerHTML).toBe('count is 1')
        
        button.click()
        expect(button.innerHTML).toBe('count is 2')
        
        button.click()
        expect(button.innerHTML).toBe('count is 3')
    })

    it('should handle multiple clicks correctly', () => {
        setupCounter(button)
        
        for (let i = 1; i <= 10; i++) {
            button.click()
            expect(button.innerHTML).toBe(`count is ${i}`)
        }
    })

    it('should work with different button elements', () => {
        const button1 = document.createElement('button')
        const button2 = document.createElement('button')
        
        setupCounter(button1)
        setupCounter(button2)
        
        button1.click()
        button1.click()
        button2.click()
        
        expect(button1.innerHTML).toBe('count is 2')
        expect(button2.innerHTML).toBe('count is 1')
    })
})