import { tableMarkdown } from '@src/components/ArticleReader/tableMarkdown';

it('converts rich table cells as single Markdown rows, including nested formatting and literal code pipes', () => {
  const table = document.createElement('table');
  table.innerHTML =
    '<tr><th>Resource</th><th>Expression</th></tr>' +
    '<tr><td><p><strong>New</strong> <a href="#deploy"><em>queue</em></a></p><p>local_name<br>ready</p></td>' +
    '<td><code>&#96;foo | bar&#96;</code></td></tr>' +
    '<tr><td>Old\nqueue</td></tr>';

  expect(tableMarkdown(table)).toBe(
    [
      '| Resource | Expression |',
      '| --- | --- |',
      '| **New** [*queue*](#deploy)<br>local\\_name<br>ready | `` `foo \\| bar` `` |',
      '| Old queue |  |',
    ].join('\n'),
  );
});

it('does not invent a header for an empty table', () => {
  expect(tableMarkdown(document.createElement('table'))).toBe('');
});
