import { uniqueEmail, uniqueName } from '../../support/commands'

/**
 * GET /me scenarios — covers TC-AUTH-013 (happy path) and TC-AUTH-014 (bad token).
 *
 * TC-AUTH-013: GET /me with a valid token returns the current user
 * TC-AUTH-014: GET /me rejects invalid/missing tokens
 */

describe('TS-AUTH-10: GET /me with valid token', () => {
  it('TC-AUTH-013: returns 200 with the user profile', () => {
    const email = uniqueEmail()
    const name = uniqueName()

    cy.registerAPI(name, email, 'password123')
    cy.loginAPI(email, 'password123').then((loginRes) => {
      const token = loginRes.body.data.token
      cy.meAPI(token).then((meRes) => {
        expect(meRes.status).to.eq(200)
        expect(meRes.body.data).to.have.property('email', email)
        expect(meRes.body.data).to.have.property('name', name)
      })
    })
  })
})

describe('TS-AUTH-11: GET /me rejects invalid/missing tokens', () => {
  it('TC-AUTH-014: rejects when no Authorization header is sent (401 or 403)', () => {
    cy.request({
      method: 'GET',
      url: '/api/v1/auth/me',
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([401, 403])
    })
  })

  it('TC-AUTH-014: rejects a malformed bearer token (401 or 403)', () => {
    cy.meAPI('not-a-real-token').then((res) => {
      expect(res.status).to.be.oneOf([401, 403])
    })
  })
})
