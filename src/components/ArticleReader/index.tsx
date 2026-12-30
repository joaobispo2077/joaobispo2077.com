import type { Article, Example } from '@src/utils/prepareArticle';

import { memo, useEffect, useRef, useState, type RefObject } from 'react';

import { Button, CloseButton, Dialog, Portal } from '@chakra-ui/react';
import { FiChevronDown } from 'react-icons/fi';

import { useTranslation } from '@src/hooks/useTranslation';
import { Content } from '@src/styles/poststyles';

import { CopyButton } from './CopyButton';
import { tableMarkdown } from './tableMarkdown';

function Outline({ sections }: { sections: Article['sections'] }) {
  const { blogTranslation: t } = useTranslation();
  const [open, setOpen] = useState(false);
  const target = useRef<HTMLElement | null>(null);
  const control = useRef<HTMLButtonElement>(null);

  return (
    <Dialog.Root
      placement="center"
      finalFocusEl={() => target.current ?? control.current}
      scrollBehavior="inside"
      open={open}
      onOpenChange={({ open }) => {
        if (open) target.current = null;
        setOpen(open);
      }}
      onExitComplete={() => {
        const el = target.current;
        if (!el) return;
        // Restore normal scroll and focus movement before jumping to the selected section.
        requestAnimationFrame(() => {
          if (!el.isConnected) return;
          window.location.hash = encodeURIComponent(el.id);
          el.focus({ preventScroll: true });
          el.scrollIntoView({ block: 'start' });
        });
      }}
    >
      <div className="outline">
        <Dialog.Trigger asChild>
          <Button
            ref={control}
            variant="plain"
            px={0}
            fontSize="md"
            fontWeight={600}
            color="brand.cyan"
            minH="44px"
            _hover={{ textDecoration: 'underline' }}
          >
            {t.onThisPage}
            <FiChevronDown />
          </Button>
        </Dialog.Trigger>
        <span>
          {sections.length} {t.sections}
        </span>
      </div>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            maxWidth="min(28rem, calc(100vw - 2rem))"
            maxHeight="85dvh"
            bg="#141218"
            color="brand.primary"
            border="1px solid #56616E"
            borderRadius="lg"
          >
            <Dialog.Header borderBottom="1px solid #34313c" py={4} pe={14}>
              <Dialog.Title>{t.onThisPage}</Dialog.Title>
            </Dialog.Header>
            <Dialog.CloseTrigger asChild>
              <CloseButton aria-label={t.close} size="lg" color="brand.cyan" />
            </Dialog.CloseTrigger>
            <Dialog.Body
              px={3}
              py={2}
              css={{
                '& a': {
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 3,
                  padding: '10px',
                  minHeight: '44px',
                  borderRadius: 'md',
                },
                '& a:hover, & a:focus-visible': {
                  background: 'brand.hover',
                  color: 'brand.cyan',
                },
                '& span': { fontSize: 'sm', color: '#a7afbd' },
              }}
            >
              <nav className="section-index" aria-label={t.onThisPage}>
                {sections.map(({ id, title }, i) => (
                  <a
                    key={id}
                    href={'#' + encodeURIComponent(id)}
                    onClick={(event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      target.current = document.getElementById(id);
                      setOpen(false);
                    }}
                  >
                    <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                    {title}
                  </a>
                ))}
              </nav>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

function useOverflow(ref: RefObject<HTMLElement | null>, wrapped = false) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || wrapped) return;
    const measure = () => setOver(node.scrollWidth > node.clientWidth + 2);
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    observer?.observe(node);
    if (node.firstElementChild) observer?.observe(node.firstElementChild);
    if (observer) return () => observer.disconnect();
    const frame = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
    };
  }, [ref, wrapped]);
  return over;
}

function Sample({ block }: { block: Example }) {
  const { blogTranslation: t } = useTranslation();
  const pre = useRef<HTMLPreElement>(null);
  const [wrap, setWrap] = useState(false);
  const overflow = useOverflow(pre, wrap);
  const { language, lines, html, filename, name, added, removed } = block;
  const terminal = language === 'bash';
  const diff = language === 'diff';
  const output = diff || language === 'output';
  const title = terminal
    ? t.terminal
    : output
      ? t.output
      : language === 'text'
        ? t.code
        : name;
  const detail =
    filename || (diff ? t.infrastructureDiff : terminal ? 'Bash' : '');
  const label = terminal
    ? lines > 1
      ? t.copyBlock
      : t.copyCommand
    : output
      ? t.copyOutput
      : t.copyCode;
  const scroll = lines > 50;
  const summary = lines + ' ' + (lines === 1 ? t.line : t.lines);
  return (
    <figure className="sample">
      <figcaption>
        <span className="sample-heading">
          <strong>{title}</strong>
          <small>
            {detail}
            {detail && (scroll || terminal) ? ' · ' : ''}
            {(!detail || scroll || terminal) && (
              <span style={{ whiteSpace: 'nowrap' }}>{summary}</span>
            )}
          </small>
        </span>
        <CopyButton label={label} read={() => pre.current?.textContent ?? ''} />
        {(overflow || scroll || diff) && (
          <div className="sample-tools">
            {diff && (
              <span>
                +{added} {t.added} · −{removed} {t.removed}
              </span>
            )}
            {scroll && <span>{t.scrollCode}</span>}
            {overflow && (
              <button
                type="button"
                aria-pressed={wrap}
                onClick={() => setWrap((v) => !v)}
              >
                {wrap ? t.unwrap : t.wrap}
              </button>
            )}
          </div>
        )}
      </figcaption>
      <pre
        ref={pre}
        className={[
          scroll ? 'long' : '',
          wrap ? 'wrap' : '',
          diff ? 'diff' : '',
        ].join(' ')}
        // Scrollable code needs a keyboard entry point in browsers that skip pre.
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={scroll || (overflow && !wrap) ? 0 : undefined}
        role="region"
        aria-label={title + ' · ' + (detail || summary)}
      >
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </figure>
  );
}

function Table({
  block,
  index,
}: {
  block: Extract<Article['blocks'][number], { type: 'table' }>;
  index: number;
}) {
  const { blogTranslation: t } = useTranslation();
  const viewport = useRef<HTMLDivElement>(null);
  const overflow = useOverflow(viewport);
  return (
    <div className="article-table">
      <div
        className="markdown-table-wrapper"
        ref={viewport}
        role={overflow ? 'region' : undefined}
        tabIndex={overflow ? 0 : undefined}
        aria-label={overflow ? t.scrollableTable + ' ' + index : undefined}
        onKeyDown={(event) => {
          if (
            !overflow ||
            event.target !== event.currentTarget ||
            event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey
          )
            return;
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            event.currentTarget.scrollLeft +=
              event.key === 'ArrowRight' ? 40 : -40;
          }
        }}
        dangerouslySetInnerHTML={{ __html: block.html }}
      />
      <div className="table-tools">
        {overflow && (
          <small>
            {t.scrollColumns.replace('{count}', String(block.columns))} →
          </small>
        )}
        <CopyButton
          iconOnly
          label={t.copyTable}
          read={() => {
            const table = viewport.current?.querySelector('table');
            return table ? tableMarkdown(table) : '';
          }}
        />
      </div>
    </div>
  );
}

// Reading progress changes on every scroll. Keep the article DOM and local scroll positions stable.
export const ArticleReader = memo(function ArticleReader({
  article,
}: {
  article: Article;
}) {
  let table = 0;
  return (
    <Content>
      {article.sections.length >= 4 && article.minutes >= 5 && (
        <Outline sections={article.sections} />
      )}
      {article.blocks.map((block, i) => {
        switch (block.type) {
          case 'html':
            return (
              <div
                key={i}
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: block.html }}
              />
            );
          case 'code':
            return <Sample key={i} block={block} />;
          case 'table':
            return <Table key={i} index={++table} block={block} />;
        }
      })}
    </Content>
  );
});
