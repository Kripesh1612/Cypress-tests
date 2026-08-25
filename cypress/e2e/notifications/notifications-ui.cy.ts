/**
 * Notification module — UI tests (notifications.html)
 *
 * Plain English rules (as seen by the user):
 *   - Page is reachable only when authenticated (redirects to login otherwise).
 *   - Page loads notifications via REST and renders them as cards.
 *   - An empty list shows "No notifications." text.
 *   - Each unread card has a "Mark Read" button.
 *   - Clicking Mark Read calls PUT /:id/read and refreshes the list.
 *   - The unread badge in the header shows the unread count.
 *
 * Note: the POST /notifications endpoint is commented out in the routes,
 * so we can't seed via the API. These UI tests cover the empty-state
 * behaviour, the page shell, and the redirect-on-no-auth path. Tests
 * that need pre-seeded notifications require either the dev to enable
 * the POST endpoint or a DB-level seeder.
 *
 * TC-NOTIF-UI-001  Page redirects to login when no token
 * TC-NOTIF-UI-002  Empty state shows "No notifications."
 * TC-NOTIF-UI-003  Unread badge is hidden when there are zero unread
 * TC-NOTIF-UI-004  Logout button is present and works
 */

describe('TS-NOTIF-UI-01: Notifications page shell', () => {
  it('TC-NOTIF-UI-001: redirects to login when no token is set', () => {
    cy.visit('/notifications.html', { failOnStatusCode: false })
    cy.url().should('include', '/index.html')
  })

  it('TC-NOTIF-UI-002: shows the empty state when there are no notifications', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitNotifications(token)
      // The page renders "No notifications." when the list is empty
      cy.get('#notificationsList').should('contain.text', 'No notifications.')
    })
  })

  it('TC-NOTIF-UI-003: unread badge is hidden when count is zero', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitNotifications(token)
      // unreadBadge uses inline display:none when count is 0
      cy.get('#unreadBadge').should('not.be.visible')
    })
  })

  it('TC-NOTIF-UI-004: logout button is present and returns to login', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitNotifications(token)
      cy.get('#btnLogout').should('exist').click()
      // api.js logout() clears localStorage and redirects
      cy.url().should('include', '/index.html')
    })
  })
})
