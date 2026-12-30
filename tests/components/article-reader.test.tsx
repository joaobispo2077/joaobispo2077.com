import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChakraProvider } from '@chakra-ui/react';

import { ArticleReader } from '@src/components/ArticleReader';
import { theme } from '@src/styles/theme';
import { prepareArticle } from '@src/utils/prepareArticle';

jest.mock('next/router', () => ({ useRouter: () => ({ locale: 'en-us' }) }));

function reader(html: string) {
  return render(
    <ChakraProvider value={theme}>
      <ArticleReader article={prepareArticle(html)} />
    </ChakraProvider>,
  );
}
const writeText = jest.fn();
beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
});

it('preserves language hints and copies the source, including indexes and indentation', async () => {
  reader(
    '<pre><code class="language-typescript">const s = a[1] &amp;&amp; b &lt; 2;\n  next();</code></pre>',
  );
  expect(screen.getByText('TypeScript')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
  await screen.findByRole('button', { name: 'Copied' });
  expect(writeText).toHaveBeenCalledWith('const s = a[1] && b < 2;\n  next();');
});

it('uses one inline reader, scrolling only beyond 50 lines', () => {
  const block = (length: number) =>
    '<pre><code class="language-sh">' +
    Array(length).fill('echo hello').join('\n') +
    '\n</code></pre>';
  const { container } = reader(block(1) + block(50) + block(51));
  const examples = container.querySelectorAll('pre');
  expect(examples[1]).not.toHaveClass('long');
  expect(examples[2]).toHaveClass('long');
  expect(examples[2].tabIndex).toBe(0);
  expect(screen.getAllByRole('button', { name: 'Copy block' })).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Copy command' })).toBeVisible();
  expect(screen.queryByRole('tab')).toBeNull();
  expect(screen.queryByText('On this page')).toBeNull();
});

it('shows a selectable fallback on failure and only confirms an accepted clipboard write', async () => {
  writeText.mockRejectedValueOnce(new Error('denied'));
  reader('<pre><code>[+] new\n[-] old</code></pre>');
  const copy = screen.getByRole('button', { name: 'Copy output' });
  fireEvent.click(copy);
  const fallback = await screen.findByRole('textbox');
  expect(fallback).toHaveFocus();
  expect(fallback).toHaveValue('[+] new\n[-] old');
  expect(copy).toHaveAttribute('data-copied', 'false');
  fireEvent.click(copy);
  await waitFor(() => expect(copy).toHaveAttribute('data-copied', 'true'));
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('copies a CMS table as Markdown with escaped pipes, preserving inline code and the icon footprint', async () => {
  reader(
    '<table><tr><th>Name</th><th>Value</th></tr><tr><td><p>A | B</p></td><td><code>x_y</code></td></tr></table>',
  );
  const copy = screen.getByRole('button', { name: 'Copy table as Markdown' });
  fireEvent.click(copy);
  await waitFor(() => expect(copy).toHaveAttribute('data-copied', 'true'));
  expect(copy.textContent).toBe('');
  expect(writeText).toHaveBeenCalledWith(
    '| Name | Value |\n| --- | --- |\n| A \\| B | `x_y` |',
  );
});

it('retains Markdown wrapper tables and stable, distinct anchors in legacy HTML', () => {
  const article = prepareArticle(
    '<h2 id="old">Start</h2><h2>Uso</h2><h2>Uso</h2><div class="markdown-table-wrapper"><table><tr><th>Hi</th></tr></table></div>',
  );
  expect(article.sections.map((s) => s.id)).toEqual(['old', 'uso', 'uso-2']);
  expect(article.blocks.filter((b) => b.type === 'table')).toHaveLength(1);
});

it('opens a long article outline by keyboard and restores focus on Escape', async () => {
  const user = userEvent.setup();
  reader(
    '<h2>Setup</h2><p>' +
      'queue '.repeat(810) +
      '</p>' +
      '<h2 id="serverless:deploy">Deploy</h2><h2>Rollback</h2><h2>Cleanup</h2>',
  );
  const trigger = screen.getByRole('button', { name: 'On this page' });
  trigger.focus();
  await user.keyboard('{Enter}');
  const nav = await screen.findByRole('navigation', { name: 'On this page' });
  expect(within(nav).getAllByRole('link')).toHaveLength(4);
  expect(within(nav).getByRole('link', { name: 'Deploy' })).toHaveAttribute(
    'href',
    '#serverless%3Adeploy',
  );
  expect(screen.getByText('Deploy', { selector: 'h2' })).toHaveAttribute(
    'tabindex',
    '-1',
  );
  await user.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveFocus());
});

function resize(element: HTMLElement, visible: number, content: number) {
  // jsdom has no layout engine. Trigger the reader's resize fallback after measuring.
  Object.defineProperties(element, {
    clientWidth: { configurable: true, value: visible },
    scrollWidth: { configurable: true, value: content },
  });
  fireEvent(window, new Event('resize'));
}

it('scrolls a wide table with arrow keys without intercepting nested controls or shortcuts', () => {
  const { container } = reader(
    '<table><tr><th>Stack</th><th>State</th></tr><tr><td><a href="#stack">Queue</a></td><td>Ready</td></tr></table>',
  );
  const viewport = container.querySelector<HTMLElement>(
    '.markdown-table-wrapper',
  )!;
  expect(viewport).not.toHaveAttribute('tabindex');
  resize(viewport, 320, 640);
  expect(screen.getByRole('region')).toHaveAttribute('tabindex', '0');
  expect(viewport).toHaveAccessibleName(/table/i);
  viewport.focus();
  fireEvent.keyDown(viewport, { key: 'ArrowRight' });
  expect(viewport.scrollLeft).toBe(40);
  fireEvent.keyDown(viewport, { key: 'ArrowLeft', shiftKey: true });
  fireEvent.keyDown(screen.getByRole('link'), { key: 'ArrowLeft' });
  expect(viewport.scrollLeft).toBe(40);
  fireEvent.keyDown(viewport, { key: 'ArrowLeft' });
  expect(viewport.scrollLeft).toBe(0);
  resize(viewport, 640, 640);
  expect(viewport).not.toHaveAttribute('tabindex');
  expect(viewport).not.toHaveAttribute('role');
});

it('toggles wrapping by keyboard only for overflowing code without changing the source', async () => {
  const user = userEvent.setup();
  const source =
    'const resources = stack.resources.filter(resource => resource.enabled)';
  reader('<pre><code class="language-ts">' + source + '</code></pre>');
  const code = screen.getByRole('region', { name: /TypeScript/ });
  expect(screen.queryByRole('button', { pressed: false })).toBeNull();
  resize(code, 300, 620);
  const toggle = screen.getByRole('button', { pressed: false });
  expect(code).toHaveAttribute('tabindex', '0');
  toggle.focus();
  await user.keyboard('{Enter}');
  expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(code).toHaveClass('wrap');
  expect(code).not.toHaveAttribute('tabindex');
  expect(code.textContent).toBe(source);
  await user.keyboard(' ');
  expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(code).toHaveAttribute('tabindex', '0');
});
