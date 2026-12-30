import { expect, qualityCase, visitQualityPage } from '../../support/quality';

const copy = {
  'en-us': {
    jobTitle: 'Senior Software Engineer',
    about: 'About',
    menu: 'Open navigation',
    home: 'JB Home',
  },
  'pt-br': {
    jobTitle: 'Engenheiro de software sênior',
    about: 'Sobre',
    menu: 'Abrir navegação',
    home: 'JB Início',
  },
};

const keys = Cypress.Keyboard.Keys;

describe('Site navigation', () => {
  qualityCase('NAV-01', 'Navigate among the main pages by keyboard', ({ locale, route, audit }) => {
    const labels = copy[locale];
    visitQualityPage(route('/'));
    cy.contains('h1', 'João Bispo').should('be.visible');
    cy.contains('main', labels.jobTitle).should('be.visible');
    cy.get('html').should('have.attr', 'lang', locale);
    audit('home');

    const destinations = [
      { label: labels.about, pathname: '/about' },
      { label: 'Roadmap', pathname: '/roadmap' },
      { label: 'Blog', pathname: '/blog/posts' },
    ];

    for (const { label, pathname } of destinations) {
      cy.contains('nav a', label).should(($link) => {
        expect($link.attr('href')).to.equal(route(pathname));
        expect($link[0].tabIndex).to.be.at.least(0);
      }).focus();
      cy.press(keys.ENTER);
      cy.location('pathname').should('eq', route(pathname));
      cy.get('main h1').should('be.visible');
    }

    cy.get(`header a[aria-label="${labels.home}"]`)
      .should(($link) => { expect($link.attr('href')).to.equal(route('/')); })
      .focus();
    cy.press(keys.ENTER);
    cy.location('pathname').should('eq', route('/'));
    cy.contains('h1', 'João Bispo').should('be.visible');
  });

  qualityCase('NAV-02', 'Operate and dismiss the mobile menu', ({ locale, route, audit }) => {
    const labels = copy[locale];
    const trigger = `button[aria-label="${labels.menu}"]`;
    visitQualityPage(route('/'));
    cy.get(trigger).should('be.visible').and('have.attr', 'aria-expanded', 'false');
    audit('home-mobile');

    cy.get(trigger).focus();
    cy.press(keys.ENTER);
    cy.get(trigger).should('have.attr', 'aria-expanded', 'true');
    cy.contains('[role="menuitem"]', labels.about).should('be.visible').and('have.focus');
    cy.contains('[role="menuitem"]', 'Roadmap').should('be.visible');
    cy.contains('[role="menuitem"]', 'Blog').should('be.visible');
    // The menu is visible during its fade-in. Audit the fully open state.
    cy.get('[role="menu"]').should('be.visible').find('[role="menuitem"]').should(($items) => {
      const browser = $items[0].ownerDocument.defaultView;
      if (!browser) {
        throw new Error('The mobile menu has no browser window');
      }
      for (const item of $items.toArray()) {
        for (let element: HTMLElement | null = item; element; element = element.parentElement) {
          expect(browser.getComputedStyle(element).opacity, `${element.tagName} opacity`).to.equal('1');
        }
      }
    });
    audit('mobile-menu-open');

    cy.press(keys.DOWN);
    cy.contains('[role="menuitem"]', 'Roadmap').should('have.focus');
    cy.press(keys.ESC);
    cy.get(trigger).should('have.focus').and('have.attr', 'aria-expanded', 'false');

    cy.get(trigger).click();
    cy.contains('[role="menuitem"]', 'Blog').should(($link) => {
      expect($link.attr('href')).to.equal(route('/blog/posts'));
    }).click();
    cy.location('pathname').should('eq', route('/blog/posts'));
    cy.get(trigger).should('have.attr', 'aria-expanded', 'false');
  });

  qualityCase('NAV-03', 'Preserve Portuguese navigation and name the footer links', ({ locale, route }) => {
    visitQualityPage(route('/'));
    cy.get('html').should('have.attr', 'lang', locale);
    cy.contains('nav a', 'Sobre').click();
    cy.location('pathname').should('eq', route('/about'));
    cy.get('html').should('have.attr', 'lang', locale);

    const profiles = [
      { name: 'GitHub', host: 'github.com', pathname: '/joaobispo2077' },
      { name: 'LinkedIn', host: 'linkedin.com', pathname: '/in/joaobispo2077' },
      { name: 'Instagram', host: 'instagram.com', pathname: '/joaobispo2077' },
    ];
    for (const { name, host, pathname } of profiles) {
      cy.get(`footer a[aria-label="${name}" i]`).should(($link) => {
        const destination = new URL($link.prop('href'));
        expect(destination.hostname.replace(/^www\./, '')).to.equal(host);
        expect(destination.pathname).to.equal(pathname);
      });
    }
  });
});
