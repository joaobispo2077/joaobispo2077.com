import {
  hasFrontmatterBlock,
  normalizeCmsHtmlToText,
  parsePostMarkdown,
} from '@src/utils/postMarkdownParser';

describe('CMS article metadata', () => {
  it('keeps an inline translation notice in the original rich text', () => {
    const html =
      '<p>--- <em>Translation in progress</em></p><p>First paragraph</p>';
    expect(hasFrontmatterBlock(html)).toBe(false);
    expect(hasFrontmatterBlock(normalizeCmsHtmlToText(html))).toBe(false);
  });

  it.each([
    ['--- Translation in progress', 'Translation in progress'],
    ['---\nNo closing fence', 'No closing fence'],
    ['----\nText\n---', 'Text'],
  ])(
    'treats %j as article text without selecting a metadata parser',
    (raw, expected) => {
      const post = parsePostMarkdown(raw);
      expect(post.hasYamlFrontmatter).toBe(false);
      expect(post.meta).toEqual({});
      expect(post.html).toContain(expected);
    },
  );

  it('reads a complete YAML header and keeps the Markdown body', () => {
    const post = parsePostMarkdown(
      '\r\n---\r\nTitle: Migration\r\nTags: [CDK, AWS]\r\n---\r\n## First step',
    );
    expect(post.hasYamlFrontmatter).toBe(true);
    expect(post.meta).toEqual({ title: 'Migration', tags: ['CDK', 'AWS'] });
    expect(post.html).toContain('id="first-step"');
  });
});
