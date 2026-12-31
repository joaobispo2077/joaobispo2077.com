import fixture from '../../../scripts/quality/fixture-data.json';
import { i18n } from '../../../src/i18n';
import { expect, qualityCase, visitQualityPage } from '../../support/quality';

const keys = Cypress.Keyboard.Keys;
const draggable = '[data-card]:not([inert])';
const placeholder = '[data-card][inert]';
const dragHandle = 'button.drag-handle';
const column = (index: number) => `[data-column="${index}"]`;

function cardIn(index: number, name: string) {
  return cy.get(column(index)).contains(draggable, name);
}

function startKeyboardDrag(from: number, to: number, name: string) {
  cardIn(from, name).find(dragHandle).should('have.attr', 'aria-describedby');
  cy.contains('nav a', 'Blog').focus().should('have.focus');
  cy.press(keys.TAB);
  cardIn(from, name).find(dragHandle).should('have.focus');
  cy.press(keys.SPACE);
  cardIn(from, name).should('have.attr', 'data-dragging', 'true');
  cy.get(placeholder).should('exist');
  cy.press(keys.RIGHT);
  cardIn(to, name).should('have.attr', 'data-dragging', 'true');
  cardIn(to, name).find(dragHandle).should('have.focus');
}

function waitForDragToSettle(name: string) {
  cy.contains(draggable, name).should('have.attr', 'data-dragging', 'false');
  // The sensor accepts another pickup only after the drop animation finishes.
  cy.get(placeholder).should('not.exist');
}

function moveByMouse(from: number, to: number, name: string) {
  // Keep both cards away from the auto-scroll edge while measuring the drag.
  cardIn(from, name).find(dragHandle).should('have.attr', 'aria-describedby');
  cardIn(from, name).find(dragHandle).then(($handle) => {
    const handle = $handle[0];
    const browser = handle.ownerDocument.defaultView;
    if (!browser) {
      throw new Error('The drag handle has no browser window');
    }
    const fromRect = handle.getBoundingClientRect();
    const start = {
      x: Math.round(fromRect.left + fromRect.width / 2),
      y: Math.round(fromRect.top + fromRect.height / 2),
    };

    cy.get(column(to)).find(draggable).first().then(($target) => {
      const targetRect = $target[0].getBoundingClientRect();
      const end = {
        x: Math.round(targetRect.left + targetRect.width / 2),
        y: Math.round(targetRect.top + targetRect.height / 2),
      };
      const pointer = (type: string, point: { x: number; y: number }, buttons = 1) =>
        new browser.PointerEvent(type, {
          view: browser,
          bubbles: true,
          cancelable: true,
          isPrimary: true,
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          buttons,
          clientX: point.x,
          clientY: point.y,
        });

      handle.dispatchEvent(pointer('pointerdown', start));
      handle.dispatchEvent(pointer('pointermove', { x: start.x + 12, y: start.y }));
      cardIn(from, name).should('have.attr', 'data-dragging', 'true');
      cy.get(placeholder).should('exist');
      cy.then(async () => {
        // Move over successive frames so collision detection sees the route.
        for (const fraction of [0.25, 0.5, 0.75, 1]) {
          await new Promise<void>((resolve) => browser.requestAnimationFrame(() => resolve()));
          browser.document.dispatchEvent(pointer('pointermove', {
            x: start.x + (end.x - start.x) * fraction,
            y: start.y + (end.y - start.y) * fraction,
          }));
        }
      });
      cardIn(to, name).should('have.attr', 'data-dragging', 'true');
      cy.then(() => { browser.document.dispatchEvent(pointer('pointerup', end, 0)); });
    });
  });
}

describe('About, Roadmap and direct routes', () => {
  qualityCase('ABOUT-01', 'Read career and education details and follow declared links', ({
    locale,
    route,
    audit,
  }) => {
    const expected = fixture.locales[locale];
    const { aboutTranslation } = i18n[locale];

    visitQualityPage(route('/about'));
    cy.contains('main h1', expected.aboutTitle ?? aboutTranslation.title).should('be.visible');
    const portrait = 'main img[alt^="João Bispo"]';
    cy.get(portrait).should('be.visible').and(($image) => {
      const { width, height } = $image[0].getBoundingClientRect();
      expect(width, 'desktop portrait width').to.equal(400);
      expect(height, 'desktop portrait height').to.equal(width);
    });
    cy.contains('main', expected.role).should('be.visible');
    cy.contains('main a', expected.company)
      .should(($link) => {
        expect($link.attr('href')).to.equal(fixture.companyUrl);
        expect($link[0].tabIndex).to.be.at.least(0);
      })
      .focus()
      .should('have.focus');
    cy.get('main a[href="https://www.ifsp.edu.br/"]')
      .should('be.visible')
      .focus()
      .should('have.focus')
      .closest('li')
      .should(($row) => {
        const mark = $row.find('[aria-hidden="true"]')[0];
        const win = mark.ownerDocument.defaultView!;
        if (win.matchMedia('(forced-colors: none)').matches) {
          expect(win.getComputedStyle(mark).backgroundImage).to.include('/organizations/ifsp.webp');
          const tint = win.getComputedStyle(mark, '::after');
          expect(tint.opacity).to.equal('1');
          expect(tint.clipPath, 'keep the tint inside the logo edges').to.equal('inset(2px)');
        }
      });
    cy.get('main a[href="https://www.cps.sp.gov.br/"]').should('be.visible');

    if (!expected.aboutTitle) {
      cy.document().then((document) => {
        const fallback = document.createElement('div');
        fallback.innerHTML = aboutTranslation.fallbackContent;
        const firstText = fallback.textContent?.trim().split(/\s+/).slice(0, 8).join(' ');
        expect(firstText, 'configured fallback intro').to.be.a('string').and.not.equal('');
        cy.contains('main', firstText ?? '').should('be.visible');
      });
      audit('about-fallback');
    } else {
      audit('about');
    }

    cy.viewport(390, 844);
    cy.get('main h1').should(($heading) => {
      const heading = $heading[0];
      const text = heading.firstChild!;
      const range = heading.ownerDocument.createRange();
      for (const match of text.textContent!.matchAll(/\S+/g)) {
        range.setStart(text, match.index);
        range.setEnd(text, match.index + match[0].length);
        expect(range.getClientRects().length, match[0]).to.equal(1);
      }
      expect(heading.scrollWidth).to.be.at.most(heading.clientWidth);
    });
    cy.get(portrait).should(($image) => {
      const image = $image[0].getBoundingClientRect();
      const intro = $image.prev()[0].getBoundingClientRect();
      expect(image.width, 'mobile portrait width').to.equal(intro.width);
      expect(image.height, 'mobile portrait height').to.equal(image.width);
      expect(image.bottom, 'portrait above biography').to.be.lessThan(intro.top);
    });
  });

  qualityCase('ROAD-01', 'Read localized roadmap columns and their cards', ({
    locale,
    route,
    audit,
  }) => {
    const expected = fixture.locales[locale];
    visitQualityPage(route('/roadmap'));
    cy.contains('main h2', expected.firstColumn).should('be.visible');
    cy.contains('main h2', expected.secondColumn).should('be.visible');
    cardIn(0, expected.movableCard).should('be.visible');
    cardIn(1, expected.otherCard).should('be.visible');
    audit('roadmap');
  });

  qualityCase('ROAD-02', 'Move, cancel, and reset a roadmap card', ({ locale, route }) => {
    const card = fixture.locales[locale].movableCard;
    visitQualityPage(route('/roadmap'));
    cardIn(0, card).should('be.visible');

    startKeyboardDrag(0, 1, card);
    cy.press(keys.ESC);
    waitForDragToSettle(card);
    cardIn(0, card).should('be.visible');
    cardIn(0, card).find(dragHandle).should('have.focus');
    cardIn(1, card).should('not.exist');

    startKeyboardDrag(0, 1, card);
    cy.press(keys.SPACE);
    waitForDragToSettle(card);
    cardIn(1, card).should('be.visible');
    cardIn(1, card).find(dragHandle).should('have.focus');
    cardIn(0, card).should('not.exist');

    cy.reload();
    cardIn(0, card).should('be.visible');
    moveByMouse(0, 1, card);
    waitForDragToSettle(card);
    cardIn(1, card).should('be.visible');
    cardIn(0, card).should('not.exist');

    cy.reload();
    cardIn(0, card).should('be.visible');
    cardIn(1, card).should('not.exist');
  });

  qualityCase('PROJECTS-01', 'Render the repository count on a direct visit and refresh', ({
    route,
    audit,
  }) => {
    visitQualityPage(route('/projects'));
    const count = new RegExp(`\\b${fixture.repositoryCount}\\b`);
    cy.contains('main h1', count).should('be.visible');
    audit('projects');
    cy.reload();
    cy.contains('main h1', count).should('be.visible');
  });

  qualityCase('THINK-01', 'Render the localized greeting on a direct visit and refresh', ({
    locale,
    route,
    audit,
  }) => {
    const greeting = i18n[locale].homeTranslation.helloWorld;
    visitQualityPage(route('/think'));
    cy.contains('main', greeting).should('be.visible');
    audit('think');
    cy.reload();
    cy.contains('main', greeting).should('be.visible');
  });
});
