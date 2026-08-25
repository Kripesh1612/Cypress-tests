import { uniqueEmail, uniqueName } from '../../support/commands'

/**
 * Login scenarios — covers TC-AUTH-008, TC-AUTH-016, TC-AUTH-017, TC-AUTH-018, TC-AUTH-019.
 * All tests drive the actual index.html (login) form and assert on the UI.
 *
 * TC-AUTH-008: Login happy path (UI)
 * TC-AUTH-016: Login with valid credentials (API + UI)
 * TC-AUTH-017: Login with wrong password
 * TC-AUTH-018: Login with non-existent email
 * TC-AUTH-019: Login with empty fields
 */

// ─── TS-AUTH-06: Login happy path ────────────────────────────────────────
describe('TS-AUTH-06: Login with valid credentials', () => {
  it('TC-AUTH-008: redirects to the dashboard after a successful login', () => {
    const email = uniqueEmail()
    const password = 'password123'

    // Seed the user via the API
    cy.registerAPI(uniqueName(), email, password)

    // Click through the login form
    cy.visit('/index.html')
    cy.loginUI(email, password)
    cy.url().should('include', '/dashboard.html')
  })
})

// ─── TS-AUTH-07: Wrong password ───────────────────────────────────────────
describe('TS-AUTH-07: Login with wrong password', () => {
  it('TC-AUTH-017: does not navigate to the dashboard (redirects back to login)', () => {
    const email = uniqueEmail()
    cy.registerAPI(uniqueName(), email, 'password123')

    cy.visit('/index.html')
    cy.bypassHTML5Validation('#loginForm')
    cy.get('#email').clear().type(email)
    cy.get('#password').clear().type('wrongPassword')
    cy.get('#loginForm button[type="submit"]').click()

    // Note: the server returns 401 on bad credentials, and the frontend's
    // api.js logs the user out on any 401, which navigates them back to
    // index.html. The contract we can verify is "user is not on dashboard".
    cy.url().should('not.include', '/dashboard.html')
  })
})

// ─── TS-AUTH-08: Non-existent email ──────────────────────────────────────
describe('TS-AUTH-08: Login with non-existent email', () => {
  it('TC-AUTH-018: does not navigate to the dashboard (redirects back to login)', () => {
    cy.visit('/index.html')
    cy.bypassHTML5Validation('#loginForm')
    cy.get('#email').clear().type('does-not-exist@test.com')
    cy.get('#password').clear().type('whatever')
    cy.get('#loginForm button[type="submit"]').click()

    // Same 401 behavior as TC-AUTH-017: the user is bounced back to login.
    cy.url().should('not.include', '/dashboard.html')
  })
})

// ─── TS-AUTH-09: Empty fields ────────────────────────────────────────────
describe('TS-AUTH-09: Login with empty fields', () => {
  beforeEach(() => {
    cy.visit('/index.html')
    cy.bypassHTML5Validation('#loginForm')
  })

  it('TC-AUTH-019: shows an error when the email is empty', () => {
    cy.get('#email').clear()
    cy.get('#password').clear().type('password123')
    cy.get('#loginForm button[type="submit"]').click()

    cy.url().should('not.include', '/dashboard.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-019: shows an error when the password is empty', () => {
    cy.get('#email').clear().type('user@test.com')
    cy.get('#password').clear()
    cy.get('#loginForm button[type="submit"]').click()

    cy.url().should('not.include', '/dashboard.html')
    cy.get('#error').should('not.be.empty')
  })

  it('TC-AUTH-019: shows an error when both fields are empty', () => {
    cy.get('#email').clear()
    cy.get('#password').clear()
    cy.get('#loginForm button[type="submit"]').click()

    cy.url().should('not.include', '/dashboard.html')
    cy.get('#error').should('not.be.empty')
  })
})
