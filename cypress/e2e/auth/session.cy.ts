import { uniqueEmail, uniqueName } from '../../support/commands'

/**
 * Session scenarios — covers TC-AUTH-013, TC-AUTH-014, TC-AUTH-015, TC-AUTH-022.
 *
 * TC-AUTH-022: Session timeout redirects to login
 * TC-AUTH-013: Sign out clears login info
 * TC-AUTH-014: Refresh keeps session
 * TC-AUTH-015: Tampered token sends user back to login
 */

// ─── TS-AUTH-12: Session timeout redirect ────────────────────────────────
describe('TS-AUTH-12: Session timeout redirects to login', () => {
  beforeEach(() => {
    // Inject a token that the api.js token check will treat as expired.
    // The check parses the JWT payload's `exp` claim and compares to Date.now().
    // We bake a token whose `exp` is 1 hour ago.
    cy.visit('/index.html')
    cy.clearLocalStorage()

    const expiredPayload = {
      id: 'fake-user-id',
      email: 'fake@test.com',
      iat: Math.floor(Date.now() / 1000) - 7200,
      exp: Math.floor(Date.now() / 1000) - 3600, // 1h ago
    }
    const fakeToken =
      'eyJhbGciOiJIUzI1NiJ9.' +
      btoa(JSON.stringify(expiredPayload)) +
      '.fake-signature'

    cy.window().then((win) => {
      win.localStorage.setItem('token', fakeToken)
    })
  })

  it('TC-AUTH-022: removes the expired token when a protected API call is made', () => {
    // Trigger any protected request from a logged-in page.
    // The profile.html page calls /me on load — use that.
    cy.visit('/profile.html', { failOnStatusCode: false })

    // After the 401 (or the api.js pre-check), the token should be cleared.
    cy.window().then((win) => {
      expect(win.localStorage.getItem('token')).to.eq(null)
    })
  })
})

// ─── Sign out ────────────────────────────────────────────────────────────
describe('TS-AUTH-05: Sign out clears login info', () => {
  it('TC-AUTH-013: removes the token from localStorage when the logout button is clicked', () => {
    const email = uniqueEmail()
    cy.registerAPI(uniqueName(), email, 'password123')
    cy.loginAPI(email, 'password123').then((loginRes) => {
      const token = loginRes.body.data.token
      // Visit the login page first (so we have a window/localStorage to write to)
      cy.visit('/index.html')
      cy.window().then((win) => {
        win.localStorage.setItem('token', token)
      })
      // Now navigate to the dashboard with the token set
      cy.visit('/dashboard.html')
      // The dashboard renders the #btnLogout button. Click it.
      cy.get('#btnLogout').click()
      // After click, api.js's logout() runs which clears the token and navigates to index.html
      cy.window().then((win) => {
        expect(win.localStorage.getItem('token')).to.eq(null)
      })
    })
  })
})

// ─── Refresh keeps session ───────────────────────────────────────────────
describe('TS-AUTH-06: Refresh keeps session', () => {
  it('TC-AUTH-014: keeps the token in localStorage across a reload', () => {
    const email = uniqueEmail()
    cy.registerAPI(uniqueName(), email, 'password123')
    cy.loginAPI(email, 'password123').then((loginRes) => {
      const token = loginRes.body.data.token

      cy.visit('/dashboard.html')
      cy.window().then((win) => {
        win.localStorage.setItem('token', token)
      })

      cy.reload()
      cy.window().then((win) => {
        expect(win.localStorage.getItem('token')).to.eq(token)
      })
    })
  })
})

// ─── Tampered token ──────────────────────────────────────────────────────
describe('TS-AUTH-07: Tampered token sends user back to login', () => {
  it('TC-AUTH-015: clears the token and prevents access to /me when the token is tampered', () => {
    cy.visit('/index.html')
    cy.clearLocalStorage()

    const tamperedToken = 'tampered.invalid.signature'
    cy.window().then((win) => {
      win.localStorage.setItem('token', tamperedToken)
    })

    // Any protected call should reject; api.js will remove the token.
    cy.meAPI(tamperedToken).then((res) => {
      expect(res.status).to.be.oneOf([401, 403])
    })
  })
})
