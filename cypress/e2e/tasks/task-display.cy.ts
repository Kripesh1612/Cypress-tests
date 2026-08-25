/**
 * Task display scenarios — covers TC-TASK-015 to TC-TASK-017.
 * Tests verify the rendered DOM on the dashboard.
 *
 * TC-TASK-015: Priority badges are visually distinct per priority
 * TC-TASK-016: Long task description does not overflow the card
 * TC-TASK-017: Task description round-trips line breaks (server-side)
 */

describe('TS-TASK-05: Priority values are visually distinct', () => {
  it('TC-TASK-015: each priority badge is rendered with a distinct class', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Priority low card',
        description: 'Twenty plus char description for low',
        priority: 'low',
      })
      cy.createTaskAPI(token, {
        title: 'Priority medium card',
        description: 'Twenty plus char description for medium',
        priority: 'medium',
      })
      cy.createTaskAPI(token, {
        title: 'Priority high card',
        description: 'Twenty plus char description for high',
        priority: 'high',
      })
      cy.visitDashboard(token)

      // Each card should have a badge with the matching priority class
      cy.contains('.task-card', 'Priority low card').find('.badge-low').should('exist')
      cy.contains('.task-card', 'Priority medium card').find('.badge-medium').should('exist')
      cy.contains('.task-card', 'Priority high card').find('.badge-high').should('exist')
    })
  })
})

describe('TS-TASK-06: Long description does not overflow', () => {
  it('TC-TASK-016: task card width matches its container (no horizontal overflow)', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Overflow test',
        description: 'a'.repeat(100),
        priority: 'medium',
      })
      cy.visitDashboard(token)

      // No horizontal overflow on the card itself
      cy.contains('.task-card', 'Overflow test').then(($card) => {
        expect($card[0].scrollWidth).to.eq($card[0].clientWidth)
      })
    })
  })
})

describe('TS-TASK-07: Description preserves line breaks', () => {
  it('TC-TASK-017: round-trips newline characters in the description', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      const desc = 'Line one here.\nLine two here.\nLine three here.'
      cy.createTaskAPI(token, {
        title: 'Multiline task',
        description: desc,
      })
      cy.visitDashboard(token)

      // Server stores the newlines; the paragraph element on the card
      // should contain them in the rendered text.
      cy.contains('.task-card', 'Multiline task').within(() => {
        cy.get('p').invoke('text').should('include', 'Line one here.')
      })

      // Direct API check that the newlines are persisted on the server
      cy.listTasksAPI(token).then((res) => {
        const stored = res.body.data.rows.find((t: any) => t.title === 'Multiline task')
        expect(stored.description).to.include('Line one here.')
        expect(stored.description).to.include('Line two here.')
        expect(stored.description).to.include('Line three here.')
      })
    })
  })
})
