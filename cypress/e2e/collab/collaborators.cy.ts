/**
 * Collaborator scenarios — covers TC-COLLAB-001 to TC-COLLAB-004.
 * All tests drive the task-detail.html page (the owner view).
 *
 * TC-COLLAB-001: Owner sees the collaborator section
 * TC-COLLAB-002: Non-owner cannot see the Collaborators section
 * TC-COLLAB-003: Adding yourself as a collaborator is prevented
 * TC-COLLAB-004: Remove button on a collaborator asks you to confirm
 */

describe('TS-COLLAB-01: Owner sees the collaborator section', () => {
  it('TC-COLLAB-001: collaborator section is visible to the task owner', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Collab test',
        description: 'A task to test collaborator flow',
      }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.visitTaskDetail(token, taskId)

        // The collab section is visible (display !== 'none')
        cy.get('#collabSection').should('be.visible')
        cy.get('#addCollabForm').should('be.visible')
        cy.get('#collabEmail').should('be.visible')
      })
    })
  })
})

describe('TS-COLLAB-02: Non-owner cannot view the task', () => {
  it('TC-COLLAB-002: an alert is shown when a different user opens the task detail', () => {
    let taskId = ''

    // User A creates a task
    cy.signupAndLogin().then((tokenA) => {
      cy.createTaskAPI(tokenA, {
        title: 'Owner only',
        description: 'A task that only the owner should see',
      }).then((createRes) => {
        taskId = createRes.body.data.id

        // User B signs up and visits the task detail
        cy.signupAndLogin().then((tokenB) => {
          // The server returns 403 for non-owner GET /tasks/:id.
          // The frontend's initTaskDetail catches it and fires an alert.
          cy.on('window:alert', (text) => {
            expect(text).to.match(/not authorized|doesnot exists/i)
          })
          cy.visitTaskDetail(tokenB, taskId)

          // The task info area is empty (no fetch succeeded)
          cy.get('#taskInfo').should('be.empty')
        })
      })
    })
  })
})

describe('TS-COLLAB-03: Cannot add self as collaborator', () => {
  it('TC-COLLAB-003: shows an alert when the owner tries to add their own email', () => {
    // Build a user manually so we have the email
    const tag = Math.random().toString(36).slice(2, 8)
    const name = 'slf' + tag
    const email = `slf${tag}-${Date.now()}@test.com`
    const password = 'password123'

    cy.registerAPI(name, email, password).then(() => {
      cy.loginAPI(email, password).then((loginRes) => {
        const token = loginRes.body.data.token

        cy.createTaskAPI(token, {
          title: 'No self collab',
          description: 'Test that self-add is blocked',
        }).then((createRes) => {
          const taskId = createRes.body.data.id
          cy.visitTaskDetail(token, taskId)

          // Try to add SELF as collaborator via the form
          cy.on('window:alert', (text) => {
            expect(text).to.not.be.empty
          })
          cy.addCollaboratorUI(email)

          // The collaborator list should still be empty (no self added)
          cy.get('#collaborators').should('contain.text', 'No collaborators yet.')
        })
      })
    })
  })
})

describe('TS-COLLAB-04: Remove a collaborator', () => {
  it('TC-COLLAB-004: clicking Remove on a collaborator removes them from the list', () => {
    let ownerToken = ''
    let taskId = ''

    cy.signupAndLogin().then((token) => {
      ownerToken = token

      cy.createTaskAPI(token, {
        title: 'Remove collab',
        description: 'Test removing a collaborator',
      }).then((createRes) => {
        taskId = createRes.body.data.id

        // Create a second user, capture their email
        const tag = Math.random().toString(36).slice(2, 8)
        const collabEmail = `clb${tag}@test.com`
        cy.registerAPI('clb' + tag, collabEmail, 'password123').then(() => {
          // Visit the task detail page
          cy.visitTaskDetail(ownerToken, taskId)

          // Add the second user via the UI form
          cy.get('#collabEmail').clear().type(collabEmail)
          cy.get('#addCollabForm button[type="submit"]').click()

          // The collaborator should appear in the list
          cy.get('#collaborators').should('contain.text', collabEmail)

          // Get the user_id from the rendered remove button
          cy.get('.btn-remove-collab').first().then(($btn) => {
            const userId = $btn.attr('data-userid')
            expect(userId).to.exist

            // Click Remove (auto-accepts confirm)
            cy.removeCollaboratorUI(userId!)

            // The collaborator should be gone — back to the empty state
            cy.get('#collaborators').should('contain.text', 'No collaborators yet.')
          })
        })
      })
    })
  })
})
