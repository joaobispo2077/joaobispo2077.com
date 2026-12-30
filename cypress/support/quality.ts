import type axe from 'axe-core';

import manifest from '../quality-cases.json';

export const expect = chai.expect;

export type Locale = 'en-us' | 'pt-br';
type Viewport = 'desktop' | 'mobile';

type Variant = {
  locale: Locale;
  viewport: Viewport;
  a11y: string[];
};

type QualityCaseContext = {
  locale: Locale;
  route: (pathname: string) => string;
  audit: (state: string) => void;
};

type AxeWindow = Cypress.AUTWindow & {
  eval: (source: string) => unknown;
  axe?: Pick<typeof axe, 'run'>;
};

const viewportSizes = {
  desktop: [1280, 800],
  mobile: [390, 844],
} as const;

export function visitQualityPage(pathname: string, options?: Partial<Cypress.VisitOptions>) {
  return cy.visit(pathname, {
    headers: { 'Accept-Language': 'en-US,en;q=0.9' },
    ...options,
  });
}

export function dispatchFocusedKeyDown(key: string, code: string) {
  return cy.focused().then(($focused) => {
    const target = $focused[0];
    const browser = target.ownerDocument.defaultView;
    if (!browser) {
      throw new Error('The focused control has no browser window');
    }
    const event = new browser.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
  });
}

export function qualityCase(
  id: string,
  title: string,
  run: (context: QualityCaseContext) => void,
) {
  const definition = manifest.cases.find((test) => test.id === id);
  if (!definition) {
    throw new Error(`Unknown required Cypress case ${id}`);
  }

  for (const variant of definition.variants as Variant[]) {
    const { locale, viewport } = variant;
    it(`[${id}][${locale}][${viewport}] ${title}`, () => {
      const [width, height] = viewportSizes[viewport];
      cy.viewport(width, height);
      cy.intercept(
        {
          method: 'GET',
          pathname: '/_next/image',
          query: { url: 'https://github.com/joaobispo2077.png' },
        },
        {
          headers: { 'content-type': 'image/svg+xml' },
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#14213d"/></svg>',
        },
      );
      run({
        locale,
        route: (pathname) =>
          locale === 'pt-br' ? `/pt-br${pathname === '/' ? '' : pathname}` : pathname,
        audit: (state) => {
          if (!variant.a11y.includes(state)) {
            throw new Error(`Unexpected accessibility state ${id}/${locale}/${state}`);
          }
          auditPage(id, variant, state);
        },
      });
    });
  }
}

function auditPage(id: string, variant: Variant, state: string) {
  cy.readFile('node_modules/axe-core/axe.min.js', 'utf8', { log: false })
    .then((source: string) => {
      return cy.window({ log: false }).then((window) => {
        const browser = window as AxeWindow;
        if (!browser.axe) {
          browser.eval(source);
        }
        if (!browser.axe) {
          throw new Error('Could not initialize axe in the application window');
        }
        return browser.axe.run(browser.document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          resultTypes: ['violations'],
        });
      });
    })
    .then(({ violations }) => {
      const details = violations.map(({ id, impact, description, helpUrl, nodes }) => ({
        id,
        impact,
        description,
        helpUrl,
        nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      }));
      return cy.task('quality:recordA11y', {
        id,
        locale: variant.locale,
        viewport: variant.viewport,
        state,
        attempt: Cypress.currentRetry,
        violations: details,
      });
    });
}
