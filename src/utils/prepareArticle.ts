import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import typescript from 'highlight.js/lib/languages/typescript';
import yaml from 'highlight.js/lib/languages/yaml';
import {
  parseFragment,
  serializeOuter,
  type DefaultTreeAdapterMap,
} from 'parse5';

import { estimateReadTime } from './date';
import { sanitizeContent } from './sanitizeContent';

type Element = DefaultTreeAdapterMap['element'];
type Child = DefaultTreeAdapterMap['childNode'];

const languages = { bash, json, python, typescript, yaml };
Object.entries(languages).forEach(([key, language]) =>
  hljs.registerLanguage(key, language),
);

const names = {
  bash: 'Bash',
  json: 'JSON',
  python: 'Python',
  typescript: 'TypeScript',
  yaml: 'YAML',
  diff: 'Diff',
  output: 'Output',
  text: 'Code',
};
type Language = keyof typeof names;
export type Example = {
  type: 'code';
  language: Language;
  name: string;
  filename: string;
  html: string;
  lines: number;
  added: number;
  removed: number;
};
export type Article = {
  sections: { id: string; title: string }[];
  blocks: (
    | Example
    | { type: 'html'; html: string }
    | { type: 'table'; html: string; columns: number }
  )[];
  minutes: number;
};
const attr = (node: Element, key: string) =>
  node.attrs.find((a) => a.name === key)?.value;
const elements = (node: Element) =>
  node.childNodes.filter((n): n is Element => 'tagName' in n);
function text(node: Child): string {
  if ('value' in node) return node.value;
  if ('tagName' in node)
    return node.tagName === 'br' ? '\n' : node.childNodes.map(text).join('');
  return '';
}

// Earlier CMS posts have no fence metadata. Prefer the author's language when present.
function languageOf(hint: string, source: string): Language {
  switch (hint) {
    case 'shell':
    case 'sh':
    case 'bash':
    case 'zsh':
      return 'bash';
    case 'diff':
    case 'patch':
      return 'diff';
    case 'console':
    case 'output':
      return 'output';
    case 'py':
    case 'python':
      return 'python';
    case 'ts':
    case 'tsx':
    case 'typescript':
      return 'typescript';
    case 'yml':
    case 'yaml':
      return 'yaml';
    case 'json':
      return 'json';
    case '':
      break;
    default:
      return 'text';
  }
  if (/^\[[+-]\]\s/.test(source)) return 'diff';
  if (
    /^(?:Resources|AWSTemplateFormatVersion|Parameters|service):/m.test(source)
  )
    return 'yaml';
  if (/^(?:import (?:json|sys|os)\b|from \S+ import |#!.*python)/.test(source))
    return 'python';
  if (
    /^(?:\$\s|[A-Z_]+=|(?:aws|npx|npm|yarn|cdk|git|curl|brew|sudo|docker|pnpm|\/bin\/bash)\s|#!.*sh)/.test(
      source,
    )
  )
    return 'bash';
  if (/^(?:\/\/|const |let |import |interface |export |type )/.test(source))
    return 'typescript';
  return 'text';
}
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function example(node: Element, precedingText: string): Example {
  const code = elements(node).find((c) => c.tagName === 'code') ?? node;
  const source = text(code);
  const hint =
    (attr(code, 'class') || attr(node, 'class') || '').match(
      /\blang(?:uage)?-([\w-]+)/,
    )?.[1] ?? '';
  const language = languageOf(hint.toLowerCase(), source.trimStart());
  const filename =
    attr(code, 'data-filename') ||
    attr(node, 'data-filename') ||
    source.match(/^\/\/\s+([\w./-]+\.(?:tsx?|jsx?|py|ya?ml|json))\b/)?.[1] ||
    (language === 'yaml' || language === 'python'
      ? precedingText.match(/(?:^|\s)([\w./-]+\.(?:py|json|ya?ml))\b/)?.[1]
      : '') ||
    '';
  let added = 0,
    removed = 0;
  let html: string;
  if (language === 'diff') {
    html = source
      .split('\n')
      .map((line) => {
        const safe = escapeHtml(line);
        if (/^(?:\[\+\]|\+(?!\+\+))/.test(line)) {
          added++;
          return '<span class="addition">' + safe + '</span>';
        }
        if (/^(?:\[-\]|-(?!--))/.test(line)) {
          removed++;
          return '<span class="deletion">' + safe + '</span>';
        }
        return '<span class="context">' + safe + '</span>';
      })
      .join('\n');
  } else if (language === 'text' || language === 'output') {
    html = escapeHtml(source);
  } else {
    html = hljs.highlight(source, { language, ignoreIllegals: true }).value;
  }
  return {
    type: 'code',
    language,
    name: names[language],
    filename,
    html,
    lines: source.replace(/\n$/, '').split('\n').length,
    added,
    removed,
  };
}

// Build at static-generation time. The browser receives highlighted HTML, not the parsers.
export function prepareArticle(html: string): Article {
  const { childNodes } = parseFragment(sanitizeContent(html));
  const blocks: Article['blocks'] = [];
  const sections: Article['sections'] = [];
  const used = new Set<string>();
  let precedingText = '';
  for (const node of childNodes) {
    if ('tagName' in node) {
      if (node.tagName === 'h2') {
        const title = text(node).trim();
        const base =
          attr(node, 'id') ||
          title
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') ||
          'section';
        let id = base;
        for (let n = 2; used.has(id); n++) id = base + '-' + n;
        used.add(id);
        node.attrs = node.attrs.filter(
          (a) => a.name !== 'id' && a.name !== 'tabindex',
        );
        node.attrs.push(
          { name: 'id', value: id },
          { name: 'tabindex', value: '-1' },
        );
        if (title) sections.push({ id, title });
      }
      if (node.tagName === 'pre') {
        blocks.push(example(node, precedingText));
        precedingText = '';
        continue;
      }
      precedingText = node.tagName === 'p' ? text(node) : '';
      const table =
        node.tagName === 'table'
          ? node
          : attr(node, 'class') === 'markdown-table-wrapper'
          ? elements(node).find((n) => n.tagName === 'table')
          : undefined;
      if (table) {
        const head = elements(table).find(
          (n) => n.tagName === 'thead' || n.tagName === 'tbody',
        );
        const row = head && elements(head)[0];
        blocks.push({
          type: 'table',
          html: serializeOuter(table),
          columns: row ? elements(row).length : 0,
        });
        continue;
      }
    }
    const fragment = serializeOuter(node);
    const previous = blocks[blocks.length - 1];
    if (previous?.type === 'html') previous.html += fragment;
    else if (fragment.trim()) blocks.push({ type: 'html', html: fragment });
  }
  return { blocks, sections, minutes: estimateReadTime(html) };
}
