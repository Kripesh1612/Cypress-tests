/**
 * Notification module — GET /api/v1/notifications/unread/count
 *
 * Plain English rules:
 *   - Auth required.
 *   - Returns 200 with `{ data: <number> }` — count of unread (read_at IS NULL)
 *     notifications for the authenticated user.
 *
 * TC-NOTIF-009  Fresh user returns 200 with count = 0
 * TC-NOTIF-010  Missing token rejected (401/403)
 */

describe('TS-NOTIF-02: Unread count', () => {
  it('TC-NOTIF-009: returns 200 and 0 for a fresh user', () => {
    cy.signupAndLogin().then((token) => {
      cy.unreadCountAPI(token).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data).to.eq(0)
      })
    })
  })

  it('TC-NOTIF-010: missing token returns 401/403', () => {
    cy.request({
      method: 'GET',
      url: '/api/v1/notifications/unread/count',
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([401, 403])
    })
  })
})
