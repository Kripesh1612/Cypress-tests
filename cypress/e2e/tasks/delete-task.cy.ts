/**
 * Delete task scenarios — covers TC-TASK-009 and TC-TASK-010.
 * Tests drive the Delete button on the task card.
 *
 * TC-TASK-009: Delete a task with OK removes it
 * TC-TASK-010: Delete a task with Cancel keeps it
 */

describe('TS-TASK-03: Delete a task removes it', () => {
  it('TC-TASK-009: clicking Delete and confirming removes the card from the dashboard', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Task to delete',
        description: 'This task will be removed shortly',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitDashboard(token)

        // Confirm the card is there
        cy.contains('.task-card', 'Task to delete').should('be.visible')

        // Click Delete (auto-accepts the confirm dialog)
        cy.deleteTaskUI(taskId)

        // The card should disappear
        cy.contains('.task-card', 'Task to delete').should('not.exist')
      })
    })
  })
})

describe('TS-TASK-03: Cancel keeps task in the list', () => {
  it('TC-TASK-010: clicking Delete and cancelling keeps the card on the dashboard', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitDashboard(token)
      cy.createTaskAPI(token, {
        title: 'Kept task',
        description: 'This task should remain',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitDashboard(token)

        cy.contains('.task-card', 'Kept task').should('be.visible')

        // Click Delete but cancel the confirm dialog
        cy.cancelDeleteUI(taskId)

        // The card should still be there
        cy.contains('.task-card', 'Kept task').should('be.visible')
      })
    })
  })
})
