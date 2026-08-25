/// <reference types="cypress" />

// ──────────────────────────────────────────────────────────────────────────
// Shared helpers for Auth tests
// ──────────────────────────────────────────────────────────────────────────

/** Generate a unique email per test so the DB never accumulates junk
 *  and tests can re-run without conflicts. */
export const uniqueEmail = (): string => {
  const ts = Date.now()
  const rand = Math.random().toString(36).slice(2, 8)
  return `cy-${ts}-${rand}@test.com`
}

/** Generate a unique name (used for tests that assert name handling).
 *  Kept under 20 characters to satisfy the register validator's max-length rule. */
export const uniqueName = (): string => {
  // 8-char alphanumeric prefix + 4-char random suffix = 13 chars, under the 20-char limit
  const rand = Math.random().toString(36).slice(2, 10)
  return `cy${rand}`
}

// ── UI helpers ───────────────────────────────────────────────────────────

/** Drive the register form on register.html. */
Cypress.Commands.add('registerUI', (name: string, email: string, password: string) => {
  cy.visit('/register.html')
  cy.get('#name').clear().type(name)
  cy.get('#email').clear().type(email)
  cy.get('#password').clear().type(password)
  cy.get('#registerForm button[type="submit"]').click()
})

/** Drive the login form on index.html (login page). */
Cypress.Commands.add('loginUI', (email: string, password: string) => {
  cy.visit('/index.html')
  cy.get('#email').clear().type(email)
  cy.get('#password').clear().type(password)
  cy.get('#loginForm button[type="submit"]').click()
})

// ── API helpers (faster, bypasses UI) ────────────────────────────────────

/** Register via API and return the response. */
Cypress.Commands.add(
  'registerAPI',
  (name: string, email: string, password: string) => {
    return cy.request({
      method: 'POST',
      url: '/api/v1/auth/register',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
      failOnStatusCode: false,
    })
  }
)

/** Login via API and return the response. */
Cypress.Commands.add(
  'loginAPI',
  (email: string, password: string) => {
    return cy.request({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      failOnStatusCode: false,
    })
  }
)

/** Hit GET /me with the bearer token from a login response. */
Cypress.Commands.add('meAPI', (token: string) => {
  return cy.request({
    method: 'GET',
    url: '/api/v1/auth/me',
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

/** Drop the token so the next test starts clean. */
Cypress.Commands.add('clearToken', () => {
  cy.clearLocalStorage()
})

/**
 * Strip the HTML5 validation attributes from a form so negative tests
 * can reach the server. The browser would otherwise block the submit
 * entirely and never show the server-side error.
 *
 *   - removes `required` from all inputs
 *   - flips `type="email"` to `type="text"` so invalid emails can be typed
 *   - removes `min` from datetime-local inputs so past dates can be typed
 *
 * Uses jQuery-style synchronous DOM mutation so missing element types
 * don't time out (the auth forms have no datetime-local, the dashboard
 * forms have no email type).
 */
Cypress.Commands.add('bypassHTML5Validation', (formSelector: string) => {
  cy.get(formSelector).then(($form) => {
    $form.find('input[required], textarea[required]').removeAttr('required')
    $form.find('input[type="email"]').attr('type', 'text')
    $form.find('input[type="datetime-local"]').removeAttr('min')
  })
})

/**
 * Suppress the next `window.alert()` that fires. Use this when the UI
 * shows an alert on success (e.g. `alert('Registered!')`) and we don't
 * want Cypress to pause or produce noise.
 *
 * Wire it up BEFORE the action that triggers the alert, e.g.:
 *   cy.on('window:alert', () => {})   // inside the test or beforeEach
 */
Cypress.Commands.add('stubAlert', () => {
  cy.on('window:alert', () => { /* swallow */ })
})

/**
 * Auto-accept every `window.confirm()` dialog (used by Delete and Remove
 * collaborator). Place this in the test BEFORE the click that triggers
 * the confirm, e.g.:
 *   cy.on('window:confirm', () => true)
 *
 * To test the "Cancel" path, register `() => false` instead.
 */

// ── Task API helpers ────────────────────────────────────────────────────

/** Create a task via the API. Returns the full response. */
Cypress.Commands.add(
  'createTaskAPI',
  (
    token: string,
    task: {
      title: string
      description?: string
      status?: 'pending' | 'in_progress' | 'completed'
      priority?: 'low' | 'medium' | 'high'
      due_date?: string
      reminder_at?: string
    }
  ) => {
    return cy.request({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: task,
      failOnStatusCode: false,
    })
  }
)

/** Get one task by id. */
Cypress.Commands.add('getTaskAPI', (token: string, id: string) => {
  return cy.request({
    method: 'GET',
    url: `/api/v1/tasks/${id}`,
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

/** List tasks with optional query params. */
Cypress.Commands.add(
  'listTasksAPI',
  (token: string, query: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(query as any).toString()
    return cy.request({
      method: 'GET',
      url: `/api/v1/tasks${qs ? '?' + qs : ''}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  }
)

/** Update a task by id. */
Cypress.Commands.add(
  'updateTaskAPI',
  (token: string, id: string, patch: Record<string, any>) => {
    return cy.request({
      method: 'PUT',
      url: `/api/v1/tasks/${id}`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: patch,
      failOnStatusCode: false,
    })
  }
)

/** Delete a task by id. */
Cypress.Commands.add('deleteTaskAPI', (token: string, id: string) => {
  return cy.request({
    method: 'DELETE',
    url: `/api/v1/tasks/${id}`,
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

// ── Collaborator API helpers ────────────────────────────────────────────

/** Add a collaborator to a task by their email. */
Cypress.Commands.add(
  'addCollaboratorAPI',
  (token: string, taskId: string, email: string) => {
    return cy.request({
      method: 'POST',
      url: `/api/v1/tasks/${taskId}/collaborators`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: { email },
      failOnStatusCode: false,
    })
  }
)

/** List collaborators on a task. */
Cypress.Commands.add('listCollaboratorsAPI', (token: string, taskId: string) => {
  return cy.request({
    method: 'GET',
    url: `/api/v1/tasks/${taskId}/collaborators`,
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

/** Remove a collaborator from a task by user id. */
Cypress.Commands.add(
  'removeCollaboratorAPI',
  (token: string, taskId: string, userId: string) => {
    return cy.request({
      method: 'DELETE',
      url: `/api/v1/tasks/${taskId}/collaborators/${userId}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  }
)

/** Helper: register + login in one call, returns the auth token. */
Cypress.Commands.add('signupAndLogin', () => {
  const email = uniqueEmail()
  const password = 'password123'
  return cy
    .registerAPI(uniqueName(), email, password)
    .then(() => cy.loginAPI(email, password).then((res) => res.body.data.token))
})

// ── Dashboard UI helpers ─────────────────────────────────────────────────

/**
 * Visit the dashboard as an authenticated user. Sets the JWT in
 * localStorage before navigating so the page's redirectIfNotAuth() passes.
 */
Cypress.Commands.add('visitDashboard', (token: string) => {
  cy.visit('/dashboard.html', { failOnStatusCode: false })
  cy.window().then((win) => {
    win.localStorage.setItem('token', token)
  })
  cy.visit('/dashboard.html')
  // Wait for the task list to render so subsequent assertions are stable
  cy.get('#tasksList').should('exist')
})

/**
 * Visit a task detail page as an authenticated user.
 */
Cypress.Commands.add('visitTaskDetail', (token: string, taskId: string) => {
  cy.visit('/task-detail.html', { failOnStatusCode: false })
  cy.window().then((win) => {
    win.localStorage.setItem('token', token)
  })
  cy.visit(`/task-detail.html?id=${taskId}`)
  cy.get('#taskInfo').should('exist')
})

/**
 * Visit the notifications page as an authenticated user.
 * Sets the JWT in localStorage before navigating so redirectIfNotAuth passes.
 */
Cypress.Commands.add('visitNotifications', (token: string) => {
  cy.visit('/notifications.html', { failOnStatusCode: false })
  cy.window().then((win) => {
    win.localStorage.setItem('token', token)
  })
  cy.visit('/notifications.html')
  // Wait for the list container to render
  cy.get('#notificationsList').should('exist')
})

/**
 * Drive the create-task modal on the dashboard.
 */
Cypress.Commands.add(
  'createTaskUI',
  (task: {
    title: string
    description?: string
    priority?: 'low' | 'medium' | 'high'
    due_date?: string
    reminder_at?: string
  }) => {
    cy.get('#btnOpenModal').click()
    cy.get('#modal').should('have.class', 'active')
    cy.get('#createTaskForm').within(() => {
      cy.get('#title').clear()
      cy.get('#title').type(task.title)
      if (task.description !== undefined) {
        cy.get('#description').clear()
        cy.get('#description').type(task.description)
      }
      if (task.priority) cy.get('#priority').select(task.priority)
      if (task.due_date) cy.get('#due_date').type(task.due_date)
      if (task.reminder_at) cy.get('#reminder_at').type(task.reminder_at)
    })
    cy.get('#createTaskForm button[type="submit"]').click()
  }
)

/**
 * Drive the edit-task modal for a specific task.
 * Finds the task card by its `data-id` and clicks its Edit button.
 */
Cypress.Commands.add(
  'editTaskUI',
  (
    taskId: string,
    patch: {
      title?: string
      description?: string
      status?: 'pending' | 'in_progress' | 'completed'
      priority?: 'low' | 'medium' | 'high'
    }
  ) => {
    cy.get(`.btn-edit[data-id="${taskId}"]`).click()
    cy.get('#editModal').should('have.class', 'active')
    cy.get('#editTaskForm').within(() => {
      if (patch.title !== undefined) {
        cy.get('#editTitle').clear()
        cy.get('#editTitle').type(patch.title)
      }
      if (patch.description !== undefined) {
        cy.get('#editDescription').clear()
        cy.get('#editDescription').type(patch.description)
      }
      if (patch.status) cy.get('#editStatus').select(patch.status)
      if (patch.priority) cy.get('#editPriority').select(patch.priority)
    })
    cy.get('#editTaskForm button[type="submit"]').click()
  }
)

/**
 * Click the Delete button on a task card. Cypress auto-accepts the
 * window.confirm() dialog by default, so this fires the actual delete.
 */
Cypress.Commands.add('deleteTaskUI', (taskId: string) => {
  cy.on('window:confirm', () => true)
  cy.get(`.btn-delete[data-id="${taskId}"]`).click()
})

/**
 * Click Delete but cancel the confirm dialog (Cancel button path).
 */
Cypress.Commands.add('cancelDeleteUI', (taskId: string) => {
  cy.on('window:confirm', () => false)
  cy.get(`.btn-delete[data-id="${taskId}"]`).click()
})

/**
 * Click the Logout button in the navbar.
 */
Cypress.Commands.add('logoutUI', () => {
  cy.get('#btnLogout').click()
})

/**
 * Drive the collaborator add form on the task detail page.
 */
Cypress.Commands.add('addCollaboratorUI', (email: string) => {
  cy.get('#addCollabForm').within(() => {
    cy.get('#collabEmail').clear()
    cy.get('#collabEmail').type(email)
  })
  cy.get('#addCollabForm button[type="submit"]').click()
})

/**
 * Click a Remove button on a collaborator (auto-accepts the confirm).
 */
Cypress.Commands.add('removeCollaboratorUI', (userId: string) => {
  cy.on('window:confirm', () => true)
  cy.get(`.btn-remove-collab[data-userid="${userId}"]`).click()
})

// ── Message API helpers ────────────────────────────────────────────────

/** List messages on a task (paginated). */
Cypress.Commands.add(
  'listMessagesAPI',
  (token: string, taskId: string, query: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(query as any).toString()
    return cy.request({
      method: 'GET',
      url: `/api/v1/tasks/${taskId}/messages${qs ? '?' + qs : ''}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  }
)

/** Send a message on a task. */
Cypress.Commands.add(
  'sendMessageAPI',
  (token: string, taskId: string, body: string) => {
    return cy.request({
      method: 'POST',
      url: `/api/v1/tasks/${taskId}/messages`,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: { body },
      failOnStatusCode: false,
    })
  }
)

// ── Notification API helpers ───────────────────────────────────────────

/** List notifications for the current user. */
Cypress.Commands.add(
  'listNotificationsAPI',
  (token: string, query: Record<string, string | number> = {}) => {
    const qs = new URLSearchParams(query as any).toString()
    return cy.request({
      method: 'GET',
      url: `/api/v1/notifications${qs ? '?' + qs : ''}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
    })
  }
)

/** Count unread notifications for the current user. */
Cypress.Commands.add('unreadCountAPI', (token: string) => {
  return cy.request({
    method: 'GET',
    url: '/api/v1/notifications/unread/count',
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

/** Mark a notification as read by id. */
Cypress.Commands.add('markAsReadAPI', (token: string, id: string) => {
  return cy.request({
    method: 'PUT',
    url: `/api/v1/notifications/${id}/read`,
    headers: { Authorization: `Bearer ${token}` },
    failOnStatusCode: false,
  })
})

declare global {
  namespace Cypress {
    interface Chainable {
      registerUI(name: string, email: string, password: string): Chainable<void>
      loginUI(email: string, password: string): Chainable<void>
      registerAPI(
        name: string,
        email: string,
        password: string
      ): Chainable<Cypress.Response<any>>
      loginAPI(
        email: string,
        password: string
      ): Chainable<Cypress.Response<any>>
      meAPI(token: string): Chainable<Cypress.Response<any>>
      clearToken(): Chainable<void>
      bypassHTML5Validation(formSelector: string): Chainable<void>
      stubAlert(): Chainable<void>
      createTaskAPI(
        token: string,
        task: {
          title: string
          description?: string
          status?: 'pending' | 'in_progress' | 'completed'
          priority?: 'low' | 'medium' | 'high'
          due_date?: string
          reminder_at?: string
        }
      ): Chainable<Cypress.Response<any>>
      getTaskAPI(token: string, id: string): Chainable<Cypress.Response<any>>
      listTasksAPI(
        token: string,
        query?: Record<string, string | number>
      ): Chainable<Cypress.Response<any>>
      updateTaskAPI(
        token: string,
        id: string,
        patch: Record<string, any>
      ): Chainable<Cypress.Response<any>>
      deleteTaskAPI(token: string, id: string): Chainable<Cypress.Response<any>>
      signupAndLogin(): Chainable<string>
      addCollaboratorAPI(
        token: string,
        taskId: string,
        email: string
      ): Chainable<Cypress.Response<any>>
      listCollaboratorsAPI(
        token: string,
        taskId: string
      ): Chainable<Cypress.Response<any>>
      removeCollaboratorAPI(
        token: string,
        taskId: string,
        userId: string
      ): Chainable<Cypress.Response<any>>
      visitDashboard(token: string): Chainable<void>
      visitTaskDetail(token: string, taskId: string): Chainable<void>
      visitNotifications(token: string): Chainable<void>
      createTaskUI(task: {
        title: string
        description?: string
        priority?: 'low' | 'medium' | 'high'
        due_date?: string
        reminder_at?: string
      }): Chainable<void>
      editTaskUI(
        taskId: string,
        patch: {
          title?: string
          description?: string
          status?: 'pending' | 'in_progress' | 'completed'
          priority?: 'low' | 'medium' | 'high'
        }
      ): Chainable<void>
      deleteTaskUI(taskId: string): Chainable<void>
      cancelDeleteUI(taskId: string): Chainable<void>
      logoutUI(): Chainable<void>
      addCollaboratorUI(email: string): Chainable<void>
      removeCollaboratorUI(userId: string): Chainable<void>
      listMessagesAPI(
        token: string,
        taskId: string,
        query?: Record<string, string | number>
      ): Chainable<Cypress.Response<any>>
      sendMessageAPI(
        token: string,
        taskId: string,
        body: string
      ): Chainable<Cypress.Response<any>>
      listNotificationsAPI(
        token: string,
        query?: Record<string, string | number>
      ): Chainable<Cypress.Response<any>>
      unreadCountAPI(token: string): Chainable<Cypress.Response<any>>
      markAsReadAPI(token: string, id: string): Chainable<Cypress.Response<any>>
    }
  }
}