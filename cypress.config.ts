import { defineConfig } from 'cypress'

export default defineConfig({
  projectId: 'tmca49',
  e2e: {
    baseUrl: 'http://127.0.0.1:3000',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.ts',
    // Default to headless-friendly viewport
    viewportWidth: 1280,
    viewportHeight: 720,
    // Don't fail tests on uncaught exceptions from third-party scripts
    defaultCommandTimeout: 8000,
  },
})