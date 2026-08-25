import { uniqueEmail, uniqueName } from '../../support/commands'

/**
 * Register scenarios — covers TC-AUTH-001 to TC-AUTH-005.
 *
 * All tests drive the actual register.html form and assert on the UI
 * (the `#error` paragraph, the URL after submission, or the success
 * alert). The browser's HTML5 validation is bypassed with
 * bypassHTML5Validation() so the server-side rules can be exercised.
 *
 * TC-AUTH-001: Register with valid credentials (happy path)
 * TC-AUTH-002: Register with duplicate email
 * TC-AUTH-003..005: Invalid email formats
 * TC-AUTH-006..009: Password validation
 * TC-AUTH-010..015: Name field validation
 */

// ─── TS-AUTH-01: Register happy path ─────────────────────────────────────
describe('TS-AUTH-01: Register with valid credentials', () => {
  it('TC-AUTH-001: creates the account and redirects to the login page', () => {
    cy.visit('/register.html')
    cy.on('window:alert', () => {}) // suppress the "Registered!" alert
    cy.registerUI(uniqueName(), uniqueEmail(), 'password123')
    cy.url().should('include', '/index.html')
  })
})

// ─── TS-AUTH-02: Duplicate email ─────────────────────────────────────────
describe('TS-AUTH-02: Register with duplicate email', () => {
  it('TC-AUTH-002: shows an error on the form when the email is already taken', () => {
    const email = uniqueEmail()
    // Seed the database by registering once via the API
    cy.registerAPI(uniqueName(), email, 'password123')

    // Now try to register via the UI with the same email
    cy.visit('/register.html')
    cy.on('window:alert', () => {})
    cy.bypassHTML5Validation('#registerForm')
    cy.registerUI(uniqueName(), email, 'password123')

    // Should stay on register.html and show an error
    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })
})

// ─── TS-AUTH-03: Invalid email formats ───────────────────────────────────
describe('TS-AUTH-03: Register with invalid email format', () => {
  const invalidEmails = [
    { label: 'missing @', value: 'usertest.com' },
    { label: 'missing domain', value: 'user@' },
    { label: 'missing TLD', value: 'user@test' },
  ]

  invalidEmails.forEach(({ label, value }) => {
    it(`TC-AUTH-003..005: shows an error for email with ${label}`, () => {
      cy.visit('/register.html')
      cy.on('window:alert', () => {})
      cy.bypassHTML5Validation('#registerForm')
      cy.get('#name').clear().type(uniqueName())
      cy.get('#email').clear().type(value)
      cy.get('#password').clear().type('password123')
      cy.get('#registerForm button[type="submit"]').click()

      // Server rejects → stays on register.html, error shown
      cy.url().should('include', '/register.html')
      cy.get('#error').should('not.be.empty')
    })
  })
})

// ─── TS-AUTH-04: Password validation ─────────────────────────────────────
describe('TS-AUTH-04: Password length and content validation', () => {
  beforeEach(() => {
    cy.visit('/register.html')
    cy.on('window:alert', () => {})
    cy.bypassHTML5Validation('#registerForm')
  })

  it('TC-AUTH-006: shows an error for an empty password', () => {
    cy.get('#name').clear().type(uniqueName())
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear()
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-007: shows an error for a too-short password (< 6 chars)', () => {
    cy.get('#name').clear().type(uniqueName())
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('abc')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-008: accepts a password at the minimum length (6 chars) and redirects', () => {
    cy.get('#name').clear().type(uniqueName())
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('abc123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/index.html')
  })

  it('TC-AUTH-009: shows an error for a password over the 20-char limit', () => {
    cy.get('#name').clear().type(uniqueName())
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('a'.repeat(21))
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })
})

// ─── TS-AUTH-05: Name field validation ───────────────────────────────────
describe('TS-AUTH-05: Name field validation', () => {
  beforeEach(() => {
    cy.visit('/register.html')
    cy.on('window:alert', () => {})
    cy.bypassHTML5Validation('#registerForm')
  })

  it('TC-AUTH-010: shows an error for an empty name', () => {
    cy.get('#name').clear()
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('password123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-011: shows an error for a 1000-character name', () => {
    cy.get('#name').clear().type('a'.repeat(1000))
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('password123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-013: shows an error for a whitespace-only name', () => {
    cy.get('#name').clear().type('   ')
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('password123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/register.html')
    cy.get('#error').should('not.be.empty')
  })

  it("TC-AUTH-014: accepts a name with allowed special chars (O'Brien-Smith)", () => {
    cy.get('#name').clear().type("O'Brien-Smith")
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('password123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/index.html')
  })

  it('TC-AUTH-015: accepts a plain ASCII name and redirects to login', () => {
    cy.get('#name').clear().type('Kripesh Parajuli')
    cy.get('#email').clear().type(uniqueEmail())
    cy.get('#password').clear().type('password123')
    cy.get('#registerForm button[type="submit"]').click()

    cy.url().should('include', '/index.html')
  })
})
