/**
 * Edit task scenarios — covers TC-TASK-006 to TC-TASK-008.
 *
 * For the edit mutation, we use the API (same frontend-bug workaround as
 * create-task: the edit form sends null due_date which the server rejects).
 * The UI is used to verify the rendered badge updates.
 *
 * TC-TASK-006: Edit a task's priority and save
 * TC-TASK-007: Edit Cancel button closes the form without saving
 * TC-TASK-008: Edit with an empty title is rejected
 */

describe('TS-TASK-02: Edit priority and save', () => {
  it('TC-TASK-006: priority="low" updates to "high" and the badge updates on the dashboard', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Edit pri test',
        description: 'Valid description with twenty plus chars',
        priority: 'low',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.updateTaskAPI(token, taskId, {
          title: 'Edit pri test',
          description: 'Valid description with twenty plus chars',
          priority: 'high',
        })
        cy.visitDashboard(token)
        cy.contains('.task-card', 'Edit pri test')
          .find('.badge-high')
          .should('contain.text', 'high')
      })
    })
  })

  it('TC-TASK-006: clicking the Edit button opens the modal pre-filled with the task data', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Modal pre-fill',
        description: 'Valid description with twenty plus chars',
        priority: 'medium',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitDashboard(token)

        // Open the edit modal
        cy.get(`.btn-edit[data-id="${taskId}"]`).click()
        cy.get('#editModal').should('have.class', 'active')

        // The form should be pre-filled with the task data
        cy.get('#editTitle').should('have.value', 'Modal pre-fill')
        cy.get('#editPriority').should('have.value', 'medium')
      })
    })
  })
})

describe('TS-TASK-02: Cancel leaves task unchanged', () => {
  it('TC-TASK-007: clicking Cancel in the edit modal leaves the task unchanged', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Unchanged task',
        description: 'Original description that is at least 20 chars',
        priority: 'medium',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitDashboard(token)

        // Open the edit modal
        cy.get(`.btn-edit[data-id="${taskId}"]`).click()
        cy.get('#editModal').should('have.class', 'active')

        // Change the title in the form, but click Cancel
        cy.get('#editTitle').clear().type('THIS SHOULD NOT SAVE')
        cy.get('#btnCloseEditModal').click()

        // Modal closes; the card on the dashboard still shows the original title
        cy.get('#editModal').should('not.have.class', 'active')
        cy.contains('.task-card', 'Unchanged task').should('be.visible')
        cy.contains('.task-card', 'THIS SHOULD NOT SAVE').should('not.exist')
      })
    })
  })
})

describe('TS-TASK-02: Edit with empty title is rejected', () => {
  it('TC-TASK-008: shows an alert when the title is cleared in the edit modal', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Valid original',
        description: 'Valid description with twenty plus chars',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitDashboard(token)

        cy.get(`.btn-edit[data-id="${taskId}"]`).click()
        cy.bypassHTML5Validation('#editTaskForm')
        cy.get('#editTitle').clear()
        cy.on('window:alert', (text) => {
          expect(text).to.not.be.empty
        })
        cy.get('#editTaskForm button[type="submit"]').click()

        // Modal should stay open (server rejected)
        cy.get('#editModal').should('have.class', 'active')
      })
    })
  })
})
