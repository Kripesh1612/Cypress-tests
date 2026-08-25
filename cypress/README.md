# Cypress Tests

Automated UI/API tests. Each test belongs to a TC ID from the QA tracker.

## Folder layout

```
cypress/
├── e2e/
│   ├── auth/             # Auth module tests
│   │   ├── register.cy.ts          # TC-AUTH-001..005
│   │   ├── login.cy.ts             # TC-AUTH-008, 016..019
│   │   ├── me.cy.ts                # TC-AUTH-013..014
│   │   └── session.cy.ts           # TC-AUTH-013, 014, 015, 022
│   ├── tasks/            # Tasks module tests
│   │   ├── create-task.cy.ts       # TC-TASK-001..005
│   │   ├── edit-task.cy.ts         # TC-TASK-006..008
│   │   ├── delete-task.cy.ts       # TC-TASK-009..010
│   │   ├── list-tasks.cy.ts        # TC-TASK-011..014
│   │   └── task-display.cy.ts      # TC-TASK-015..017
│   ├── collab/           # Collaborators module tests
│   │   └── collaborators.cy.ts     # TC-COLLAB-001..004
│   ├── messages/         # Messages module tests
│   │   ├── send-message.cy.ts
│   │   ├── list-messages.cy.ts
│   │   └── chat-ui.cy.ts
│   └── notifications/    # Notifications module tests
│       ├── list-notifications.cy.ts
│       ├── mark-as-read.cy.ts
│       ├── unread-count.cy.ts
│       └── notifications-ui.cy.ts
└── support/
    ├── commands.ts       # Custom Cypress commands (registerAPI, loginAPI, etc.)
    └── e2e.ts            # Loads commands globally
cypress.config.ts         # Cypress config (baseUrl, viewport, etc.)
```

Tests are grouped by **feature behavior**, not 1-per-TC. The TC ID lives at the start of every `it()` name so the tracker mapping is preserved.

## Setup

```bash
npm install                       # adds cypress as a dev dependency
```

## Run

```bash
# 1. Start the dev server in one terminal
npm run dev

# 2. In another terminal, open the Cypress UI
npm run cy:open

# Or run headless in the terminal
npm run cy:run

# Just one module
npm run cy:run:auth
npm run cy:run:tasks
npm run cy:run:collab
npm run cy:run:messages
npm run cy:run:notifications
```

## Custom commands

- `cy.registerUI(name, email, password)` — drives the register form
- `cy.loginUI(email, password)` — drives the login form
- `cy.registerAPI(name, email, password)` — direct API call
- `cy.loginAPI(email, password)` — direct API call, returns full response
- `cy.meAPI(token)` — calls GET /auth/me
- `cy.signupAndLogin()` — register + login in one shot, returns token
- `cy.createTaskAPI(token, task)` / `cy.getTaskAPI(token, id)` / `cy.listTasksAPI(token, query)` / `cy.updateTaskAPI(token, id, patch)` / `cy.deleteTaskAPI(token, id)`
- `cy.addCollaboratorAPI(token, taskId, email)` / `cy.listCollaboratorsAPI(token, taskId)` / `cy.removeCollaboratorAPI(token, taskId, userId)`
- `cy.listMessagesAPI(token, taskId, query?)` / `cy.sendMessageAPI(token, taskId, body)`
- `cy.listNotificationsAPI(token, query?)` / `cy.unreadCountAPI(token)` / `cy.markAsReadAPI(token, id)`
- `cy.clearToken()` — clears localStorage
- `cy.visitDashboard(token)` / `cy.visitTaskDetail(token, taskId)` / `cy.visitNotifications(token)`
- `cy.bypassHTML5Validation(formSelector)` — strips HTML5 validation so server-side errors are reachable
- `cy.stubAlert()` — swallows the next `window.alert()`

## Test → Tracker mapping

### Auth (`cypress/e2e/auth/`)

| Cypress spec | TC ID | Scenario |
|--------------|-------|----------|
| register.cy.ts | TC-AUTH-001 | Register happy path |
| register.cy.ts | TC-AUTH-002 | Register duplicate email |
| register.cy.ts | TC-AUTH-003..005 | Register invalid email formats |
| register.cy.ts | TC-AUTH-006..009 | Register password validation |
| register.cy.ts | TC-AUTH-010..015 | Register name validation |
| login.cy.ts | TC-AUTH-008 | Login happy path (UI) |
| login.cy.ts | TC-AUTH-016 | Login happy path (API) |
| login.cy.ts | TC-AUTH-017 | Login wrong password |
| login.cy.ts | TC-AUTH-018 | Login unknown email |
| login.cy.ts | TC-AUTH-019 | Login empty fields |
| me.cy.ts | TC-AUTH-013 | GET /me happy path |
| me.cy.ts | TC-AUTH-014 | GET /me rejects bad token |
| session.cy.ts | TC-AUTH-022 | Session timeout redirect |
| session.cy.ts | TC-AUTH-013 | Sign out |
| session.cy.ts | TC-AUTH-014 | Refresh keeps session |
| session.cy.ts | TC-AUTH-015 | Tampered token |

### Tasks (`cypress/e2e/tasks/`)

| Cypress spec | TC ID | Scenario |
|--------------|-------|----------|
| create-task.cy.ts | TC-TASK-001 | Create with valid fields |
| create-task.cy.ts | TC-TASK-002 | Create with empty title |
| create-task.cy.ts | TC-TASK-003 | Create past due date |
| create-task.cy.ts | TC-TASK-004 | Priority enum |
| create-task.cy.ts | TC-TASK-005 | Status enum |
| edit-task.cy.ts | TC-TASK-006 | Edit priority |
| edit-task.cy.ts | TC-TASK-007 | Edit cancel |
| edit-task.cy.ts | TC-TASK-008 | Edit empty title rejected |
| delete-task.cy.ts | TC-TASK-009 | Delete task |
| delete-task.cy.ts | TC-TASK-010 | Delete cancel |
| list-tasks.cy.ts | TC-TASK-011 | Owner sees own tasks |
| list-tasks.cy.ts | TC-TASK-012 | Filter by status |
| list-tasks.cy.ts | TC-TASK-013 | Filter by priority |
| list-tasks.cy.ts | TC-TASK-014 | Filter no matches |
| task-display.cy.ts | TC-TASK-015 | Priority values distinct |
| task-display.cy.ts | TC-TASK-016 | Long description no overflow |
| task-display.cy.ts | TC-TASK-017 | Newlines preserved |

### Collab (`cypress/e2e/collab/`)

| Cypress spec | TC ID | Scenario |
|--------------|-------|----------|
| collaborators.cy.ts | TC-COLLAB-001 | Owner sees collaborator section |
| collaborators.cy.ts | TC-COLLAB-002 | Non-owner rejected |
| collaborators.cy.ts | TC-COLLAB-003 | Cannot add self |
| collaborators.cy.ts | TC-COLLAB-004 | Remove collaborator |

### Messages (`cypress/e2e/messages/`)

| Cypress spec | TC ID | Scenario |
|--------------|-------|----------|
| send-message.cy.ts | TC-MSG-001..008 | Send happy path, collab allowed, non-member rejected, validation (empty/short/long), HTML escape, auth |
| list-messages.cy.ts | TC-MSG-009..016 | List happy path, empty, collab, non-member, pagination, auth, bad id |

### Notifications (`cypress/e2e/notifications/`)

| Cypress spec | TC ID | Scenario |
|--------------|-------|----------|
| list-notifications.cy.ts | TC-NOTIF-001..008 | List happy path, meta envelope, pagination, unreadOnly, auth, validation |
| unread-count.cy.ts | TC-NOTIF-009..010 | Unread count happy path, auth |
| mark-as-read.cy.ts | TC-NOTIF-011..014 | Mark as read validation, not-found, auth, cross-user |
| notifications-ui.cy.ts | TC-NOTIF-UI-001..004 | UI: redirect, empty state, badge, logout |
| chat-ui.cy.ts | TC-MSG-UI-001..005 | UI: chat shell, input, send/enter guards, logout |

## Notes

- The dev server must be running on `http://127.0.0.1:3000` before tests run.
- The rate limiter on `/auth/register` and `/auth/login` is currently disabled in `src/routes/authRoutes.ts` so the suite can run. Re-enable it before any production push.
- Every test uses a unique email (`cy-<timestamp>-<rand>@test.com`) so reruns don't collide.
