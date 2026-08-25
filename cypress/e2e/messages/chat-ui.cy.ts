/**
 * Message module — UI tests (chat on task-detail.html)
 *
 * Plain English rules (as seen by the user):
 *   - On a task detail page, the chat section has an input + Send button.
 *   - Typing into the input is allowed; pressing Enter or clicking Send
 *     emits a socket event (NOT a REST call).
 *   - Receiving messages appends them to the chat box (also via socket).
 *
 * Implementation note: chat.js uses Socket.IO (`io('http://.../chat')`)
 * for both sending and receiving. The REST POST endpoint exists for
 * programmatic/test use only — the UI does not call it.
 *
 * Because driving Socket.IO from Cypress is flaky in CI and out of
 * scope for this suite, these tests cover the UI shell only:
 *
 * TC-MSG-UI-001  Chat box, input, and send button render on task detail
 * TC-MSG-UI-002  Input accepts typed text
 * TC-MSG-UI-003  Clicking Send with empty input does not throw
 * TC-MSG-UI-004  Pressing Enter with empty input does not throw
 * TC-MSG-UI-005  Logout button is present and works
 *
 * Full send/receive UI flow (typing a message and seeing it appear)
 * requires socket-level test tooling — see TS-MSG-UI note in the
 * tracker.
 */

describe('TS-MSG-UI-01: Chat UI shell on the task detail page', () => {
  let taskId = ''

  beforeEach(() => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, {
        title: 'Chat UI task',
        description: 'a description long enough for validator',
      }).then((createRes) => {
        taskId = createRes.body.data.id
      })
    })
  })

  it('TC-MSG-UI-001: chat box, input, and send button all render', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitTaskDetail(token, taskId)
      cy.get('#chatMessages').should('exist')
      cy.get('#chatInput').should('exist')
      cy.get('#btnSendChat').should('exist')
    })
  })

  it('TC-MSG-UI-002: input accepts typed text', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitTaskDetail(token, taskId)
      cy.get('#chatInput').clear().type('hello chat')
      cy.get('#chatInput').should('have.value', 'hello chat')
    })
  })

  it('TC-MSG-UI-003: clicking Send with empty input does not throw', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitTaskDetail(token, taskId)
      // chat.js guards with: if (!body) return; — no network call
      cy.get('#btnSendChat').click()
      // No assertion beyond "did not error"; the page is still here
      cy.get('#chatInput').should('exist')
    })
  })

  it('TC-MSG-UI-004: pressing Enter with empty input does not throw', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitTaskDetail(token, taskId)
      // Pressing Enter triggers the same guard
      cy.get('#chatInput').type('{enter}')
      cy.get('#chatInput').should('exist')
    })
  })

  it('TC-MSG-UI-005: logout button is present and returns to login', () => {
    cy.signupAndLogin().then((token) => {
      cy.visitTaskDetail(token, taskId)
      cy.get('#btnLogout').should('exist').click()
      cy.url().should('include', '/index.html')
    })
  })
})
