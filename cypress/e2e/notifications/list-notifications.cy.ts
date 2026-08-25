/**
 * Notification module — GET /api/v1/notifications
 *
 * Plain English rules:
 *   - Auth required.
 *   - Returns 200 with `{ data: rows, meta: { page, limit, total }, message }`.
 *   - Query: page (default 1, positive int), limit (default 10, max 100),
 *     unreadOnly ('true' | 'false').
 *   - Notifications are scoped to the authenticated user.
 *
 * Note: this app has no public POST route for notifications (the create
 * endpoint is commented out in routes; notifications are seeded internally
 * by the reminder cron). So we test the empty-state + validation/auth
 * paths. Once a notification is seeded, list/mark/count behave per spec.
 *
 * TC-NOTIF-001  GET / returns 200 with array and meta
 * TC-NOTIF-002  Empty list returns rows=[] and total=0
 * TC-NOTIF-003  Pagination — limit honored
 * TC-NOTIF-004  Pagination — page=2 honored
 * TC-NOTIF-005  unreadOnly=true query accepted (filters server-side)
 * TC-NOTIF-006  Missing token rejected (401/403)
 * TC-NOTIF-007  Invalid limit (>100) rejected (400)
 * TC-NOTIF-008  Invalid page (0 / negative) rejected (400)
 */

describe('TS-NOTIF-01: List notifications', () => {
  it('TC-NOTIF-001: returns 200 with array and meta envelope', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data).to.be.an('array')
        expect(res.body.meta).to.exist
        expect(res.body.meta.page).to.eq(1)
        expect(res.body.meta.limit).to.eq(10)
        expect(res.body.meta.total).to.eq(0)
      })
    })
  })

  it('TC-NOTIF-002: empty list for a fresh user returns rows=[] and total=0', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data.length).to.eq(0)
        expect(res.body.meta.total).to.eq(0)
      })
    })
  })

  it('TC-NOTIF-003: limit=5 returns at most 5 (and reflects in meta)', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token, { limit: 5 }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.meta.limit).to.eq(5)
        expect(res.body.data.length).to.be.lte(5)
      })
    })
  })

  it('TC-NOTIF-004: page=2 is accepted and reflected in meta', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token, { page: 2, limit: 3 }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.meta.page).to.eq(2)
        expect(res.body.meta.limit).to.eq(3)
      })
    })
  })

  it('TC-NOTIF-005: unreadOnly=true is accepted', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token, { unreadOnly: 'true' }).then((res) => {
        expect(res.status).to.eq(200)
        expect(res.body.data).to.be.an('array')
      })
    })
  })

  it('TC-NOTIF-006: missing token returns 401/403', () => {
    cy.request({
      method: 'GET',
      url: '/api/v1/notifications',
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([401, 403])
    })
  })

  it('TC-NOTIF-007: limit > 100 is rejected (400)', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token, { limit: 101 }).then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })

  it('TC-NOTIF-008: page = 0 is rejected (400)', () => {
    cy.signupAndLogin().then((token) => {
      cy.listNotificationsAPI(token, { page: 0 }).then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })
})
