/**
 * List/filter task scenarios — covers TC-TASK-011 to TC-TASK-014.
 * All tests drive the dashboard's filter dropdowns and verify the
 * rendered task list.
 *
 * TC-TASK-011: Dashboard shows the tasks you own
 * TC-TASK-012: Filter by status narrows the list
 * TC-TASK-013: Filter by priority narrows the list
 * TC-TASK-014: A filter that matches no tasks shows an empty state
 */

describe('TS-TASK-04: Owner sees only their own tasks', () => {
  it("TC-TASK-011: shows the owner's own tasks on the dashboard", () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Owner task one',
        description: 'Belongs to the first signed-in user',
      })
      cy.createTaskAPI(token, {
        title: 'Owner task two',
        description: 'Also belongs to the first signed-in user',
      })
      cy.visitDashboard(token)

      cy.get('#tasksList').within(() => {
        cy.contains('.task-card', 'Owner task one').should('be.visible')
        cy.contains('.task-card', 'Owner task two').should('be.visible')
      })
    })
  })

  it("TC-TASK-011: does not show another user's tasks on the dashboard", () => {
    // User A creates a secret task
    cy.signupAndLogin().then((tokenA) => {
      cy.createTaskAPI(tokenA, {
        title: 'Secret task',
        description: 'Should not leak to other user',
      })

      // User B signs up and visits their dashboard
      cy.signupAndLogin().then((tokenB) => {
        cy.visitDashboard(tokenB)
        cy.contains('.task-card', 'Secret task').should('not.exist')
      })
    })
  })
})

describe('TS-TASK-04: Filter by status=completed', () => {
  it('TC-TASK-012: shows only completed tasks when the status filter is applied', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      // Create one pending, one completed task
      cy.createTaskAPI(token, {
        title: 'Pending task',
        description: 'Should not appear in completed filter',
        status: 'pending',
      })
      cy.createTaskAPI(token, {
        title: 'Completed task',
        description: 'Should appear in completed filter',
        status: 'completed',
      })
      cy.visitDashboard(token)

      // Apply the completed filter
      cy.get('#filterStatus').select('completed')
      cy.get('#btnFilter').click()

      cy.get('#tasksList').within(() => {
        cy.contains('.task-card', 'Completed task').should('be.visible')
        cy.contains('.task-card', 'Pending task').should('not.exist')
      })
    })
  })
})

describe('TS-TASK-04: Filter by priority=high', () => {
  it('TC-TASK-013: shows only high-priority tasks when the priority filter is applied', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Low pri task',
        description: 'Should not appear in high-priority filter',
        priority: 'low',
      })
      cy.createTaskAPI(token, {
        title: 'High pri task',
        description: 'Should appear in high-priority filter',
        priority: 'high',
      })
      cy.visitDashboard(token)

      cy.get('#filterPriority').select('high')
      cy.get('#btnFilter').click()

      cy.get('#tasksList').within(() => {
        cy.contains('.task-card', 'High pri task').should('be.visible')
        cy.contains('.task-card', 'Low pri task').should('not.exist')
      })
    })
  })
})

describe('TS-TASK-04: Filter with no matches returns empty state', () => {
  it('TC-TASK-014: shows the "No tasks found." message when nothing matches', () => {
    cy.signupAndLogin().then((token) => {
      // Fresh account — no tasks created
      cy.visitDashboard(token)

      cy.get('#filterStatus').select('completed')
      cy.get('#btnFilter').click()

      cy.get('#tasksList').should('contain.text', 'No tasks found.')
    })
  })
})
