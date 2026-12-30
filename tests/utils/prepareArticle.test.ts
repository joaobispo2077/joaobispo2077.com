import { prepareArticle } from '@src/utils/prepareArticle';

function content(html: string) {
  const { blocks } = prepareArticle(html);
  const article = document.createElement('article');
  article.innerHTML = blocks.map((block) => block.html).join('');
  return article;
}

it('sanitizes CMS prose and table cells before preserving links, images and accessible headers', () => {
  const article = content(
    '<h2 id="deploy">Deploy</h2>' +
      '<p onclick="alert(1)">See <a href="#deploy">this section</a></p>' +
      '<script>alert(1)</script>' +
      '<div class="half-image unrelated"><img src="https://example.org/stack.svg" alt="Stack" onerror="alert(1)"></div>' +
      '<table><tr><th scope="col">Guide</th></tr><tr><td>' +
      '<a href="https://example.org/docs" target="_blank">Documentation</a>' +
      '<a href="javascript:alert(1)">Unsafe</a></td></tr></table>',
  );

  expect(article.querySelector('script,[onclick],[onerror]')).toBeNull();
  expect(article.querySelector('p a')).toHaveAttribute('href', '#deploy');
  expect(article.querySelector('.half-image img')).toHaveAttribute(
    'alt',
    'Stack',
  );
  expect(article.querySelector('.unrelated')).toBeNull();
  expect(article.querySelector('th')).toHaveAttribute('scope', 'col');
  const [docs, unsafe] = article.querySelectorAll('td a');
  expect(docs).toHaveAttribute('href', 'https://example.org/docs');
  expect(docs).toHaveAttribute('rel', 'noopener noreferrer');
  expect(unsafe).not.toHaveAttribute('href');
  expect(unsafe).toHaveTextContent('Unsafe');
});

it('detects legacy CMS snippets, keeps neighboring filenames local and respects explicit output', () => {
  const { blocks } = prepareArticle(
    '<p>In <code>infra/stack.yml</code>:</p>' +
      '<pre>Resources:<br>  Queue: {}</pre>' +
      '<pre>Resources:<br>  Api: {}</pre>' +
      '<pre>// lib/app.ts\nconst stack = buildStack()</pre>' +
      '<pre>npx cdk diff</pre>' +
      '<pre data-filename="deploy.py"><code>import os</code></pre>' +
      '<pre><code class="language-console">npx cdk diff</code></pre>',
  );

  expect(blocks.filter((b) => b.type === 'code')).toMatchObject([
    { language: 'yaml', filename: 'infra/stack.yml', lines: 2 },
    { language: 'yaml', filename: '' },
    { language: 'typescript', filename: 'lib/app.ts' },
    { language: 'bash' },
    { language: 'python', filename: 'deploy.py' },
    { language: 'output' },
  ]);
});

it('excludes patch headers from change counts and keeps escaped source as text', () => {
  const patch =
    '--- old\n+++ new\n@@ change @@\n- before\n+ &lt;img src="example"&gt;';
  const { blocks } = prepareArticle(
    '<pre><code class="lang-patch">' + patch + '</code></pre>',
  );
  expect(blocks[0]).toMatchObject({
    language: 'diff',
    added: 1,
    removed: 1,
    lines: 5,
  });
  const code = document.createElement('code');
  code.innerHTML = blocks[0].html;
  expect(code.querySelector('img')).toBeNull();
  expect(code.querySelector('.addition')).toHaveTextContent(
    '+ <img src="example">',
  );
  expect(code.querySelector('.deletion')).toHaveTextContent('- before');
});
