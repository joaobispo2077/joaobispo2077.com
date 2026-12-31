import fixture from '../../../scripts/quality/fixture-data.json';
import { dispatchFocusedKeyDown, expect, qualityCase, visitQualityPage } from '../../support/quality';

const labels = {
  'en-us': {
    trigger: 'Share post',
    dialog: 'Share',
    url: 'Link to the post',
    copy: 'Copy',
    copied: 'Copied',
    denial: 'Could not copy the link. Select the link to copy it manually.',
    missing: 'Don’t panic.',
    galaxies: 'Page not found. I checked 42 galaxies.',
    recover: 'Back to the blog',
  },
  'pt-br': {
    trigger: 'Compartilhar post',
    dialog: 'Compartilhar',
    url: 'Link para o post',
    copy: 'Copiar',
    copied: 'Copiado',
    denial: 'Não foi possível copiar o link. Selecione o link para copiá-lo manualmente.',
    missing: 'Não entre em pânico.',
    galaxies: 'Página não encontrada. Procurei em 42 galáxias.',
    recover: 'Voltar ao blog',
  },
};

const article = (slug: string) => `/blog/posts/${slug}`;
const keys = Cypress.Keyboard.Keys;
const dialog = '[role="dialog"]';
const articleTable = 'main .markdown-table-wrapper[role="region"]';
const copyLinks = [
  ['LinkedIn', 'www.linkedin.com', 'url'],
  ['WhatsApp', 'wa.me', 'text'],
  ['Twitter', 'twitter.com', 'url'],
  ['Telegram', 'telegram.me', 'url'],
  ['Reddit', 'www.reddit.com', 'url'],
  ['Pinterest', 'pinterest.com', 'url'],
  ['Facebook', 'www.facebook.com', 'u'],
] as const;

function visitWithClipboard(pathname: string, writeText: (text: string) => Promise<void>) {
  visitQualityPage(pathname, {
    onBeforeLoad(window) {
      Object.defineProperty(window.navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
    },
  });
}

describe('Blog reading and sharing', () => {
  qualityCase('BLOG-01', 'Open a localized article from the blog list', ({
    locale,
    route,
    audit,
  }) => {
    const expected = fixture.locales[locale];
    const guide = route(article(fixture.slugs.guide));
    const legacy = route(article(fixture.slugs.legacy));

    visitQualityPage(route('/blog/posts'));
    cy.contains('main a', expected.guideTitle).should('have.attr', 'href', guide);
    cy.contains('main a', expected.legacyTitle).should('have.attr', 'href', legacy);
    audit('blog-index');
    cy.contains('main a', expected.guideTitle).click();
    cy.location('pathname').should('eq', guide);
    cy.contains('main h1', expected.guideTitle).should('be.visible');
  });

  qualityCase('BLOG-02', 'Read both article formats and use a heading link and table on mobile', ({
    locale,
    route,
    audit,
  }) => {
    const expected = fixture.locales[locale];
    const guide = route(article(fixture.slugs.guide));
    visitQualityPage(guide);
    cy.contains('main h1', expected.guideTitle).should('be.visible');
    cy.contains('main h2', expected.guideHeading).should('be.visible').then(($heading) => {
      const sectionId = $heading.attr('id');
      expect(sectionId, 'addressable article heading').to.be.a('string').and.not.equal('');
      const fragment = `#${encodeURIComponent(sectionId ?? '')}`;
      visitQualityPage(`${guide}${fragment}`);
      cy.location('hash').should('eq', fragment);
      cy.contains('main h2', expected.guideHeading).should('be.visible');
    });
    const citation = `main a[href="${fixture.citationUrl}"]`;
    cy.get(citation).should('be.visible').and(($link) => {
      expect($link.css('text-decoration-line')).to.equal('underline');
      expect($link.css('color')).not.to.equal($link.parent().css('color'));
    });

    cy.get(articleTable).should(($wrapper) => {
      expect($wrapper.attr('tabindex')).to.equal('0');
      expect($wrapper.attr('aria-label')).to.be.a('string').and.not.equal('');
      expect($wrapper[0].scrollWidth, 'table width').to.be.greaterThan($wrapper[0].clientWidth);
    });
    cy.get(citation).focus().should('have.focus');
    cy.press(keys.TAB);
    cy.get(articleTable).should('have.focus');
    dispatchFocusedKeyDown('ArrowRight', 'ArrowRight');
    cy.get(articleTable).should(($wrapper) => {
      expect($wrapper[0].scrollLeft, 'keyboard scroll position').to.be.greaterThan(0);
    });
    cy.document().should((document) => {
      expect(document.documentElement.scrollWidth, 'page width').to.be.at.most(
        document.documentElement.clientWidth + 2,
      );
    });
    cy.scrollTo('bottom');
    cy.get('main [role="progressbar"]').invoke('attr', 'aria-valuenow').should((value) => {
      expect(Number(value), 'reading progress').to.be.greaterThan(0);
    });
    audit('blog-article-markdown');

    visitQualityPage(route(article(fixture.slugs.legacy)));
    cy.contains('main h1', expected.legacyTitle).should('be.visible');
    cy.contains('main', expected.legacyText).should('be.visible');
    if (locale === 'en-us') {
      cy.contains('main article em', 'Translation in progress').should('be.visible');
    }
    audit('blog-article-html');
  });

  qualityCase('BLOG-03', 'Use the share dialog with successful and denied clipboard access', ({
    locale,
    route,
    audit,
  }) => {
    const copy = labels[locale];
    const path = route(article(fixture.slugs.guide));
    const base = Cypress.config('baseUrl');
    if (!base) {
      throw new Error('The quality suite requires a candidate base URL');
    }
    const url = new URL(path, base).href;
    const trigger = `button[aria-label="${copy.trigger}"]`;
    const textbox = `${dialog} input[aria-label="${copy.url}"]`;
    const copyButton = () => cy.contains(`${dialog} button`, copy.copy);
    let completeClipboardWrite: (() => void) | undefined;
    const write = cy.stub().callsFake(
      () => new Promise<void>((resolve) => { completeClipboardWrite = resolve; }),
    );

    visitWithClipboard(path, write);
    // This role is assigned by the article after its client-side effect mounts.
    cy.get(articleTable).should('have.attr', 'tabindex', '0');
    cy.get('nav button[aria-haspopup="menu"]').focus().should('have.focus');
    cy.press(keys.TAB);
    cy.get(trigger).should('have.focus').click();
    cy.contains(dialog, copy.dialog).should('be.visible');
    cy.get(dialog).should('have.attr', 'aria-modal', 'true');
    cy.get<HTMLInputElement>(textbox).should(($input) => {
      expect($input.val()).to.equal(url);
      expect($input[0].readOnly).to.equal(true);
    });
    for (const [name, hostname, parameter] of copyLinks) {
      cy.get(`${dialog} a[aria-label="${name}"]`).should(($link) => {
        const destination = new URL($link.prop('href'));
        expect(destination.hostname).to.equal(hostname);
        expect(destination.searchParams.get(parameter)).to.equal(url);
      });
    }
    cy.get(`${dialog} a[href^="mailto:"]`).scrollIntoView().should('be.visible');
    copyButton().focus();
    cy.press(keys.TAB);
    cy.focused().closest(dialog).should('exist');
    audit('share-dialog');

    copyButton().click();
    cy.wrap(write).should('have.been.calledOnceWithExactly', url);
    cy.contains(copy.copied).should('not.exist');
    cy.then(() => {
      expect(completeClipboardWrite, 'pending clipboard write').to.be.a('function');
      completeClipboardWrite?.();
    });
    cy.contains(copy.copied).should('be.visible');
    cy.press(keys.ESC);
    cy.get(dialog).should('not.exist');
    cy.get(trigger).should('have.focus');

    const rejectedWrite = cy.stub().rejects(new DOMException('Clipboard permission denied', 'NotAllowedError'));
    visitWithClipboard(path, rejectedWrite);
    cy.get(articleTable).should('have.attr', 'tabindex', '0');
    cy.get(trigger).click();
    copyButton().click();
    cy.contains(copy.denial).should('be.visible');
    cy.contains(copy.copied).should('not.exist');
    cy.get<HTMLInputElement>(textbox).focus().then(($input) => {
      const input = $input[0];
      input.select();
      expect(input.selectionStart).to.equal(0);
      expect(input.selectionEnd).to.equal(url.length);
    });
    audit('clipboard-denied');
  });

  qualityCase('BLOG-04', 'Return HTTP 404 for missing articles and provide keyboard recovery', ({
    locale,
    route,
    audit,
  }) => {
    const copy = labels[locale];
    const checkMissingArticle = (slug: string, state: string) => {
      const path = route(article(slug));
      cy.request({ url: path, failOnStatusCode: false }).its('status').should('eq', 404);
      visitQualityPage(path, { failOnStatusCode: false });
      cy.title().should('match', /^404 . .+ \| João Bispo$/);
      cy.contains('main h1', copy.missing).should('be.visible');
      cy.contains('main p', copy.galaxies).should('be.visible');
      cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex');
      cy.get('img[fetchpriority="high"]').should('have.length', 1)
        .and('have.attr', 'src', '/assets/images/404/Marvin.webp');
      cy.get('img[src="/assets/images/404/Earth.webp"]').parent().should(($earth) => {
        const earth = $earth[0];
        const win = earth.ownerDocument.defaultView!;
        const moon = win.getComputedStyle(earth, '::after');
        expect(parseFloat(moon.width) / earth.getBoundingClientRect().width).to.be.closeTo(0.273, 0.01);
        const sky = earth.parentElement!;
        const motion = win.matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
        expect(sky.getAnimations({ subtree: true })).to.have.length(motion.matches ? 4 : 0);
      });
      cy.get('main img[alt=""]').should('be.visible').and(($img) => {
        const mobile = $img[0].ownerDocument.documentElement.clientWidth < 950;
        expect(($img[0] as HTMLImageElement).currentSrc).to.include(
          mobile ? '/404/Marvin-mobile.webp' : '/404/Marvin.webp',
        );
        expect(($img[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0);
      });
      cy.get('main a').first().should('have.attr', 'href', route('/'));
      audit(state);
      cy.contains('main a', copy.recover).focus().should('have.focus');
      cy.press(keys.ENTER);
      cy.location('pathname').should('eq', route('/blog/posts'));
    };

    checkMissingArticle(fixture.slugs.missing, 'article-not-found');
    if (locale === 'pt-br') {
      checkMissingArticle(fixture.slugs.englishOnly, 'article-translation-not-found');
    }
  });
});
