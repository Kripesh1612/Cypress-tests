/**
 * Message module — POST /api/v1/tasks/:id/messages
 *
 * Plain English rules:
 *   - Caller must be the owner of the task OR a collaborator on it.
 *   - body: string, 2..1000 chars, HTML-escaped on the server.
 *   - Returns 201 with the created message (incl. sender info).
 *
 * TC-MSG-001  Owner sends a message (happy path)
 * TC-MSG-002  Collaborator sends a message
 * TC-MSG-003  Non-member cannot send (403/404)
 * TC-MSG-004  Empty body is rejected (400)
 * TC-MSG-005  Body too short (< 2 chars) is rejected (400)
 * TC-MSG-006  Body too long (> 1000 chars) is rejected (400)
 * TC-MSG-007  HTML in body is escaped
 * TC-MSG-008  Missing token is rejected (401/403)
 */

// ─── TS-MSG-01: Owner can send ──────────────────────────────────────────
describe('TS-MSG-01: Owner sends a message on a task', () => {
  it('TC-MSG-001: returns 201 with the created message', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'Msg owner', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        cy.sendMessageAPI(token, taskId, 'Hello from owner').then((res) => {
          expect(res.status).to.eq(201)
          expect(res.body.data.body).to.eq('Hello from owner')
          expect(res.body.data.sender).to.exist
          expect(res.body.data.sender.id).to.be.a('string')
        })
      })
    })
  })
})

// ─── TS-MSG-02: Collaborator can send ──────────────────────────────────
describe('TS-MSG-02: Collaborator sends a message', () => {
  it('TC-MSG-002: returns 201 when a collaborator sends', () => {
    let ownerToken = ''
    const tag = Math.random().toString(36).slice(2, 8)
    const collabEmail = `mb${tag}@test.com`

    cy.signupAndLogin().then((token) => {
      ownerToken = token
      cy.createTaskAPI(token, { title: 'Msg collab', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        // Register the collaborator FIRST (the add-collaborator endpoint
        // resolves email → user_id, so the user must already exist)
        cy.registerAPI('mb' + tag, collabEmail, 'password123').then(() => {
          // Owner adds a collaborator
          cy.addCollaboratorAPI(ownerToken, taskId, collabEmail).then(() => {
            // Log in as the collaborator
            cy.loginAPI(collabEmail, 'password123').then((loginRes) => {
              const collabToken = loginRes.body.data.token

              cy.sendMessageAPI(collabToken, taskId, 'Hi from collab').then((res) => {
                expect(res.status).to.eq(201)
                expect(res.body.data.body).to.eq('Hi from collab')
              })
            })
          })
        })
      })
    })
  })
})

// ─── TS-MSG-03: Non-member cannot send ─────────────────────────────────
describe('TS-MSG-03: Non-member cannot send a message', () => {
  it('TC-MSG-003: returns 403/404 when a different user tries to send', () => {
    let ownerToken = ''

    cy.signupAndLogin().then((token) => {
      ownerToken = token
      cy.createTaskAPI(token, { title: 'Msg private', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        // A different, non-collaborator user
        cy.signupAndLogin().then((otherToken) => {
          cy.sendMessageAPI(otherToken, taskId, 'I should not be able to').then((res) => {
            expect(res.status).to.not.eq(201)
            expect(res.status).to.be.oneOf([403, 404])
          })
        })
      })
    })
  })
})

// ─── TS-MSG-04: Validation — empty / short / long body ─────────────────
describe('TS-MSG-04: Body validation', () => {
  let taskId = ''

  beforeEach(() => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'Msg validation', description: 'a description long enough for validator' }).then((createRes) => {
        taskId = createRes.body.data.id
      })
    })
  })

  it('TC-MSG-004: rejects empty body', () => {
    cy.signupAndLogin().then((token) => {
      cy.sendMessageAPI(token, taskId, '').then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })

  it('TC-MSG-005: rejects body shorter than 2 chars', () => {
    cy.signupAndLogin().then((token) => {
      cy.sendMessageAPI(token, taskId, 'a').then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })

  it('TC-MSG-006: rejects body longer than 1000 chars', () => {
    cy.signupAndLogin().then((token) => {
      cy.sendMessageAPI(token, taskId, 'x'.repeat(1001)).then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })
})

// ─── TS-MSG-05: HTML escaping ──────────────────────────────────────────
describe('TS-MSG-05: HTML in body is escaped', () => {
  it('TC-MSG-007: server escapes <script> tags', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'Msg escape', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        cy.sendMessageAPI(token, taskId, '<script>alert(1)</script>').then((res) => {
          expect(res.status).to.eq(201)
          // The raw < should be escaped to &lt;
          expect(res.body.data.body).to.not.include('<script>')
          expect(res.body.data.body).to.include('&lt;script&gt;')
        })
      })
    })
  })
})

// ─── TS-MSG-06: Auth required ──────────────────────────────────────────
describe('TS-MSG-06: Sending requires a token', () => {
  it('TC-MSG-008: returns 401/403 with no Authorization header', () => {
    // Use a real task id but no token
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'Msg auth', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        cy.request({
          method: 'POST',
          url: `/api/v1/tasks/${taskId}/messages`,
          headers: { 'Content-Type': 'application/json' },
          body: { body: 'no token' },
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.be.oneOf([401, 403])
        })
      })
    })
  })
})
