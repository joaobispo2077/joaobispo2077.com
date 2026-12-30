import { css } from '@emotion/react';

import { readerStyles } from './readerStyles';
import { brandColors } from './theme';

export const postsMarkdownStyles = css`
  ${readerStyles}
  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    cursor: pointer;

    a[href^='#'] {
      color: inherit;
      text-decoration: none;
      cursor: pointer;
      transition: color 0.2s ease, text-decoration-color 0.2s ease;
    }

    a[href^='#']:hover {
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 3px;
      color: ${brandColors.secondary};
    }
  }

  h1:before {
    content: '# ';
  }

  h2:before {
    content: '## ';
  }

  h3:before {
    content: '### ';
  }

  a.reference-link {
    color: ${brandColors.secondary};
    text-decoration: none;
    cursor: pointer;
    transition: color 0.2s ease, text-decoration-color 0.2s ease;
  }

  a.reference-link:hover {
    color: ${brandColors.yellow};
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .markdown-table-wrapper {
    position: relative;
    overflow-x: auto;
    max-width: 100%;
    margin: 0;
    border: 1px solid ${brandColors.hover};
    border-radius: 0.5rem;
    -webkit-overflow-scrolling: touch;
  }

  .markdown-table-wrapper:focus-visible {
    outline: 2px solid ${brandColors.cyan};
    outline-offset: 2px;
  }

  .markdown-table-wrapper table {
    width: 100%;
    min-width: 100%;
    margin: 0;
    border: 0;
  }

  .markdown-table-wrapper th,
  .markdown-table-wrapper td {
    white-space: normal;
    overflow-wrap: normal;
    min-width: 6.125rem;
    p {
      margin: 0;
    }
    code {
      padding: 0.12rem 0.25rem;
      word-break: normal;
      overflow-wrap: normal;
    }
  }
`;
