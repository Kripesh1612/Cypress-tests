/**
 * Message module — GET /api/v1/tasks/:id/messages
 *
 * Plain English rules:
 *   - Caller must be the owner of the task OR a collaborator on it.
 *   - Query params: page (default 1), limit (default 10).
 *   - Returns 200 with `{ data: { rows, count } }`.
 *   - Ordered ASC by created_at.
 *
 * TC-MSG-009  Owner lists messages on their task (happy path)
 * TC-MSG-010  Empty list when no messages exist
 * TC-MSG-011  Collaborator can list
 * TC-MSG-012  Non-member cannot list (403/404)
 * TC-MSG-013  Pagination — limit caps the result
 * TC-MSG-014  Pagination — page 2 returns the next slice
 * TC-MSG-015  Missing token rejected (401/403)
 * TC-MSG-016  Invalid task id rejected (400/404)
 */

// ─── TS-MSG-07: Owner can list ─────────────────────────────────────────
describe('TS-MSG-07: Owner lists messages', () => {
  it('TC-MSG-009: returns 200 and an array of messages', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'List owner', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        // Seed 2 messages
        cy.sendMessageAPI(token, taskId, 'first')
        cy.sendMessageAPI(token, taskId, 'second')

        cy.listMessagesAPI(token, taskId).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.data.rows).to.be.an('array')
          expect(res.body.data.rows.length).to.eq(2)
          // Sender info should be joined in
          expect(res.body.data.rows[0].sender).to.exist
          // Ascending order: 'first' before 'second'
          expect(res.body.data.rows[0].body).to.eq('first')
          expect(res.body.data.rows[1].body).to.eq('second')
        })
      })
    })
  })

  it('TC-MSG-010: empty list when no messages exist', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'List empty', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id

        cy.listMessagesAPI(token, taskId).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.data.rows).to.be.an('array')
          expect(res.body.data.rows.length).to.eq(0)
          expect(res.body.data.count).to.eq(0)
        })
      })
    })
  })
})

// ─── TS-MSG-08: Collaborator can list ──────────────────────────────────
describe('TS-MSG-08: Collaborator lists messages', () => {
  it('TC-MSG-011: returns 200 when a collaborator lists', () => {
    let ownerToken = ''
    const tag = Math.random().toString(36).slice(2, 8)
    const collabEmail = `ml${tag}@test.com`

    cy.signupAndLogin().then((token) => {
      ownerToken = token
      cy.createTaskAPI(token, { title: 'List collab', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.sendMessageAPI(ownerToken, taskId, 'msg from owner')
        cy.registerAPI('ml' + tag, collabEmail, 'password123').then(() => {
          cy.addCollaboratorAPI(ownerToken, taskId, collabEmail).then(() => {
            cy.loginAPI(collabEmail, 'password123').then((loginRes) => {
              const collabToken = loginRes.body.data.token
              cy.listMessagesAPI(collabToken, taskId).then((res) => {
                expect(res.status).to.eq(200)
                expect(res.body.data.rows.length).to.eq(1)
              })
            })
          })
        })
      })
    })
  })
})

// ─── TS-MSG-09: Non-member cannot list ─────────────────────────────────
describe('TS-MSG-09: Non-member cannot list messages', () => {
  it('TC-MSG-012: returns 403/404 for a different user', () => {
    let ownerToken = ''
    cy.signupAndLogin().then((token) => {
      ownerToken = token
      cy.createTaskAPI(token, { title: 'List private', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.signupAndLogin().then((otherToken) => {
          cy.listMessagesAPI(otherToken, taskId).then((res) => {
            expect(res.status).to.not.eq(200)
            expect(res.status).to.be.oneOf([403, 404])
          })
        })
      })
    })
  })
})

// ─── TS-MSG-10: Pagination ─────────────────────────────────────────────
describe('TS-MSG-10: Pagination caps the result', () => {
  it('TC-MSG-013: limit=2 returns at most 2 messages', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'List page', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        // Send 4 messages
        cy.sendMessageAPI(token, taskId, 'm1')
        cy.sendMessageAPI(token, taskId, 'm2')
        cy.sendMessageAPI(token, taskId, 'm3')
        cy.sendMessageAPI(token, taskId, 'm4')

        cy.listMessagesAPI(token, taskId, { limit: 2 }).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.data.rows.length).to.eq(2)
          expect(res.body.data.count).to.eq(4)
        })
      })
    })
  })

  it('TC-MSG-014: page=2 returns the next slice', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'List page2', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.sendMessageAPI(token, taskId, 'm1')
        cy.sendMessageAPI(token, taskId, 'm2')
        cy.sendMessageAPI(token, taskId, 'm3')
        cy.sendMessageAPI(token, taskId, 'm4')

        cy.listMessagesAPI(token, taskId, { limit: 2, page: 2 }).then((res) => {
          expect(res.status).to.eq(200)
          expect(res.body.data.rows.length).to.eq(2)
          // Ascending order: m3 then m4
          expect(res.body.data.rows[0].body).to.eq('m3')
          expect(res.body.data.rows[1].body).to.eq('m4')
        })
      })
    })
  })
})

// ─── TS-MSG-11: Auth + bad ids ─────────────────────────────────────────
describe('TS-MSG-11: Auth and id validation', () => {
  it('TC-MSG-015: returns 401/403 with no token', () => {
    cy.signupAndLogin().then((token) => {
      cy.createTaskAPI(token, { title: 'List auth', description: 'a description long enough for validator' }).then((createRes) => {
        const taskId = createRes.body.data.id
        cy.request({
          method: 'GET',
          url: `/api/v1/tasks/${taskId}/messages`,
          failOnStatusCode: false,
        }).then((res) => {
          expect(res.status).to.be.oneOf([401, 403])
        })
      })
    })
  })

  it('TC-MSG-016: invalid task id format returns 400', () => {
    cy.signupAndLogin().then((token) => {
      cy.request({
        method: 'GET',
        url: '/api/v1/tasks/not-a-uuid/messages',
        headers: { Authorization: `Bearer ${token}` },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(400)
      })
    })
  })
})
