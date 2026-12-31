import { css } from '@emotion/react';

import { brandColors as brand } from './theme';

export const readerStyles = css`
  .article-prose {
    display: contents;
  }
  .article-prose a[href]:not([href^='#']) {
    color: ${brand.cyan};
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }
  .article-prose a[href]:not([href^='#']):is(:hover, :focus-visible) {
    text-decoration-thickness: 2px;
  }
  h2[id] {
    scroll-margin-top: 1.25rem;
  }
  .outline,
  .sample figcaption,
  .sample-tools,
  .table-tools {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
  }
  .outline {
    font-size: 1rem;
    color: ${brand.secondary};
    margin-top: -1rem;
  }
  .sample,
  .article-table {
    margin: 1.5rem 0;
    min-width: 0;
    max-width: 100%;
  }
  .sample {
    background: #111017;
    border: 1px solid #393444;
    border-radius: 10px;
    overflow: hidden;
  }
  .sample figcaption {
    background: #191620;
    padding: 0.6rem 0.8rem;
    border-bottom: 1px solid #393444;
    gap: 0.3rem 0.5rem;
  }
  .sample-heading {
    flex: 1 1 7rem;
    min-width: 0;
  }
  .sample-heading strong,
  .sample-heading small {
    display: block;
    line-height: 1.45;
  }
  .sample-heading strong {
    font-size: 1rem;
    color: ${brand.primary};
  }
  .sample small,
  .article-table small,
  .sample-tools {
    color: #b7c0ce;
    font-size: 0.875rem;
    line-height: 1.45;
  }
  .sample-tools {
    flex: 1 0 100%;
    border-top: 1px solid #393444;
    min-height: 2rem;
    padding-top: 0.25rem;
  }
  .sample-tools button {
    color: ${brand.cyan};
    margin-left: auto;
    min-height: 44px;
    padding: 0 0.25rem;
    font-weight: 600;
  }
  .sample-tools button:hover {
    text-decoration: underline;
  }
  .copy,
  .manual button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    min-width: 44px;
    min-height: 44px;
    padding: 0.5rem 0.625rem;
    border-radius: 0.5rem;
    border: 1px solid #827790;
    background: #292431;
    color: ${brand.primary};
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.3;
    transition: background 0.15s, color 0.15s;
  }
  .copy.icon-only {
    background: transparent;
    border-color: transparent;
    color: #a7afbd;
    width: 44px;
    height: 44px;
    padding: 0;
  }
  .copy:hover,
  .manual button:hover {
    background: #393343;
    color: white;
  }
  .copy[data-copied='true'] {
    color: ${brand.green};
  }
  .copy:not(.icon-only) {
    min-width: 7.6rem;
  }
  .sample button:focus-visible,
  .manual textarea:focus-visible,
  .article-table button:focus-visible,
  .sample pre:focus-visible {
    outline: 2px solid ${brand.cyan};
    outline-offset: -2px;
  }
  .manual {
    flex: 1 0 100%;
    font-size: 0.9rem;
    line-height: 1.5;
    padding: 0.5rem 0.25rem;
  }
  .manual textarea {
    display: block;
    color: ${brand.primary};
    background: ${brand.background};
    width: 100%;
    min-height: 6rem;
    padding: 0.5rem;
    margin: 0.5rem 0;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .article-table {
    display: flex;
    flex-direction: column;
  }
  .table-tools {
    order: -1;
    justify-content: space-between;
    gap: 0 0.2rem;
  }
  .table-tools .copy {
    margin-left: auto;
  }
  .sample pre,
  .sample pre code {
    background: transparent;
    border-radius: 0;
    margin: 0;
    color: #f8f8f2;
    white-space: pre;
    word-break: normal;
    overflow-wrap: normal;
    font: 0.9375rem/1.6 Consolas, 'Courier New', monospace;
    tab-size: 2;
    letter-spacing: normal;
  }
  .sample pre {
    overflow: auto;
    padding: 1rem;
  }
  .sample pre.long {
    max-height: min(60vh, 32rem);
  }
  .sample pre code {
    display: block;
    width: max-content;
    min-width: 100%;
    padding: 0;
  }
  .sample pre.wrap,
  .sample pre.wrap code {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    width: 100%;
  }
  .sample .hljs-keyword,
  .sample .hljs-operator,
  .sample .hljs-selector-tag {
    color: #ff89c6;
  }
  .sample .hljs-string,
  .sample .hljs-regexp {
    color: #fff492;
  }
  .sample .hljs-number,
  .sample .hljs-literal,
  .sample .hljs-variable {
    color: #c9a6ff;
  }
  .sample .hljs-type,
  .sample .hljs-attr,
  .sample .hljs-built_in {
    color: #83efff;
  }
  .sample .hljs-title,
  .sample .hljs-function .hljs-title {
    color: #9bf6ab;
  }
  .sample .hljs-comment,
  .sample .hljs-meta {
    color: #a4b1c9;
  }
  .sample pre.diff {
    padding: 0;
  }
  .sample pre.diff code {
    line-height: 0;
  }
  .sample pre.diff span {
    display: block;
    line-height: 1.6;
    padding: 0.55rem 0.8rem;
    border-left: 3px solid currentColor;
  }
  .sample pre.diff .context {
    min-height: 1.6em;
    border-color: transparent;
  }
  .sample .addition {
    background: #17332a;
    color: #98f5bc;
  }
  .sample .deletion {
    background: #3a202c;
    color: #ffb4bc;
  }
  @media (max-width: 480px) {
    .sample pre,
    .sample pre code {
      font-size: 0.8125rem;
    }
    .sample figcaption {
      padding: 0.5rem 0.65rem;
    }
    .sample-heading {
      flex-basis: 6rem;
    }
    .sample .copy {
      font-size: 0.8125rem;
    }
  }
`;
