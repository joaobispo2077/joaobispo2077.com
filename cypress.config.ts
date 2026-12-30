import { appendFileSync } from 'node:fs';

import { defineConfig } from 'cypress';

// Read bypass here so CI can pass VERCEL_AUTOMATION_BYPASS_SECRET (GitHub secret name).
const vercelProtectionBypass =
  process.env.VERCEL_AUTOMATION_BYPASS_SECRET ||
  process.env.CYPRESS_VERCEL_PROTECTION_BYPASS ||
  '';

const accessibilityEvidenceFile = process.env.QUALITY_A11Y_FILE;

export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || 'http://localhost:3000',
    specPattern: accessibilityEvidenceFile
      ? 'cypress/e2e/quality/**/*.cy.ts'
      : 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    excludeSpecPattern: accessibilityEvidenceFile ? [] : ['**/quality/**'],
    supportFile: 'cypress/support/e2e.ts',
    // Remote previews (Vercel) can cold-start; CI runners vary in latency.
    pageLoadTimeout: 120000,
    defaultCommandTimeout: 20000,
    retries: { runMode: 2, openMode: 0 },
    setupNodeEvents(on) {
      on('task', {
        'quality:recordA11y'(result: unknown) {
          if (accessibilityEvidenceFile) {
            appendFileSync(
              accessibilityEvidenceFile,
              JSON.stringify(result) + '\n',
            );
          }
          return null;
        },
      });
      if (accessibilityEvidenceFile) {
        on('before:browser:launch', (browser, launchOptions) => {
          if (browser.name === 'electron' && browser.isHeadless) {
            launchOptions.preferences.width = 1280;
            launchOptions.preferences.height = 720;
          } else if (browser.name === 'chrome' && browser.isHeadless) {
            launchOptions.args.push(
              '--window-size=1280,720',
              '--force-device-scale-factor=1',
            );
          }
          return launchOptions;
        });
      }
    },
    env: {
      vercelProtectionBypass,
    },
  },
});
