import { defineConfig } from '@playwright/test'

// PORT=3001 npm test, when 3000 is taken.
const url = `http://localhost:${process.env.PORT ?? '3000'}`

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  use: { baseURL: url },
  // Its own start each time: an app that runs already does not send to Mocksend.
  webServer: { command: 'next dev', url, reuseExistingServer: false },
})
