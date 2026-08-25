# Cypress E2E Suite

End-to-end test suite for a tasks app (REST API + UI). Each test maps 1:1 to a TC ID in the QA tracker spreadsheet.

## What's covered

| Module        | Spec files                                                 | Tests |
|---------------|------------------------------------------------------------|-------|
| Auth (API)    | `cypress/e2e/auth/*.cy.ts`                                 | 22    |
| Tasks (API)   | `cypress/e2e/tasks/*.cy.ts`                                | 23    |
| Collaborators (API) | `cypress/e2e/collab/*.cy.ts`                          | 4     |
| Messages (API)| `cypress/e2e/messages/send-message.cy.ts` + `list-messages.cy.ts` | 16 |
| Notifications (API) | `cypress/e2e/notifications/{list,mark-as-read,unread-count}.cy.ts` | 14 |
| Messages (UI) | `cypress/e2e/messages/chat-ui.cy.ts`                       | 5     |
| Notifications (UI) | `cypress/e2e/notifications/notifications-ui.cy.ts`     | 4     |
| **Total**     |                                                            | **93**|

Test IDs follow the pattern `TC-<MODULE>-<NNN>` (e.g. `TC-AUTH-001`, `TC-MSG-007`, `TC-NOTIF-014`).

## Prerequisites

- Node.js 18+
- The API server running on `http://127.0.0.1:3000`
- Frontend served on the same port (Cypress hits `http://127.0.0.1:3000/index.html`, etc.)

## Setup

```bash
npm install
```

## How to run

### Open the Cypress GUI (for development)

```bash
npm run cy:open
```

### Run everything headlessly

```bash
npm run cy:run
```

### Run a single module

```bash
npm run cy:run:auth           # API: auth only
npm run cy:run:tasks          # API: tasks only
npm run cy:run:collab         # API: collaborators only
npm run cy:run:messages       # API: messages only
npm run cy:run:notifications  # API: notifications only
npm run cy:run:messages:ui        # UI: chat shell
npm run cy:run:notifications:ui   # UI: notifications page
```

## Project layout

```
cypress.config.ts          # Cypress config (baseUrl, timeouts)
cypress/
  tsconfig.json            # TS config (cypress/ has its own because root
                           #   tsconfig.rootDir excludes it)
  support/
    commands.ts            # Custom commands (registerAPI, loginAPI,
                           #   createTaskAPI, addCollaboratorAPI,
                           #   sendMessageAPI, markAsReadAPI, etc.)
    e2e.ts                 # Cypress support entry — imports commands
  e2e/
    auth/                  # register, login, me, session
    tasks/                 # create, list, get, update, delete, display
    collab/                # collaborator add/list/remove
    messages/              # send, list, chat-ui
    notifications/         # list, mark-as-read, unread-count, ui
```

## Custom commands

All wrappers set `failOnStatusCode: false` so error responses stay testable.

### Auth
- `registerUI(name, email, password)` — drives the register form
- `loginUI(email, password)` — drives the login form
- `registerAPI(name, email, password)` — `POST /api/v1/auth/register`
- `loginAPI(email, password)` — `POST /api/v1/auth/login`
- `meAPI(token)` — `GET /api/v1/auth/me`
- `signupAndLogin()` — register + login, returns the token

### Tasks
- `createTaskAPI(token, task)` — `POST /api/v1/tasks`
- `getTaskAPI(token, id)` — `GET /api/v1/tasks/:id`
- `listTasksAPI(token, query?)` — `GET /api/v1/tasks`
- `updateTaskAPI(token, id, patch)` — `PUT /api/v1/tasks/:id`
- `deleteTaskAPI(token, id)` — `DELETE /api/v1/tasks/:id`
- `createTaskUI(task)` — drives the create modal
- `editTaskUI(taskId, patch)` — drives the edit modal
- `deleteTaskUI(taskId)` / `cancelDeleteUI(taskId)` — click Delete / Cancel confirm
- `visitDashboard(token)` — open dashboard with token set
- `visitTaskDetail(token, taskId)` — open task detail with token set

### Collaborators
- `addCollaboratorAPI(token, taskId, email)` — `POST /:id/collaborators`
- `listCollaboratorsAPI(token, taskId)` — `GET /:id/collaborators`
- `removeCollaboratorAPI(token, taskId, userId)` — `DELETE /:id/collaborators/:userId`
- `addCollaboratorUI(email)` / `removeCollaboratorUI(userId)` — drive the UI

### Messages
- `listMessagesAPI(token, taskId, query?)` — `GET /:id/messages`
- `sendMessageAPI(token, taskId, body)` — `POST /:id/messages`

### Notifications
- `listNotificationsAPI(token, query?)` — `GET /notifications`
- `unreadCountAPI(token)` — `GET /notifications/unread/count`
- `markAsReadAPI(token, id)` — `PUT /notifications/:id/read`
- `visitNotifications(token)` — open notifications page with token set

### UI helpers
- `bypassHTML5Validation(formSelector)` — strips `required`/email/min so server-side errors are reachable
- `stubAlert()` — swallow the next `window.alert()`

## Mapping failures back to the tracker

Every `it()` block is named with the TC ID. When a test fails:

1. Cypress output shows e.g. `AssertionError: TC-TASK-016: expected 201 but got 400`
2. Open the API QA tracker
3. Find `TC-TASK-016` → update with `Actual Result: 400`, `Status: Open` (or `Closed-Fixed`/`Closed-Not Fixed` per your convention)

## Known limitations

- **Message UI send/receive**: the chat client uses Socket.IO for both send and receive. Driving real-time sockets from Cypress is flaky in CI, so the chat UI specs cover the shell only (input renders, empty send doesn't error). Full UI send/receive coverage would need either a REST fallback in the client or socket-level test tooling.
- **Notification UI happy path**: `POST /api/v1/notifications` is commented out in the routes, so there's no API way to seed a notification. The notifications UI specs cover empty-state and shell only. Uncommenting that route (one line) would unlock "render card → click Mark Read → badge updates" tests.

## Configuration

`cypress.config.ts`:
- `baseUrl: 'http://127.0.0.1:3000'` — change if your server runs elsewhere
- `defaultCommandTimeout: 8000`
- `viewportWidth/Height: 1280x720`

## Notes

- The rate limiter on `/api/v1/auth/*` is 3 req/min. If you re-run auth tests rapidly, you may hit 429s — wait a minute or run other modules first.
- Tasks test setup creates a few tasks per test. The DB will accumulate rows over time. Truncate `tasks` periodically if disk matters.
- All tests use unique email/name per run (`uniqueEmail()` and `uniqueName()` in `support/commands.ts`), so they can be re-run without cleanup.
