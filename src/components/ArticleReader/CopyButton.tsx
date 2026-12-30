import { useEffect, useRef, useState } from 'react';

import { FiCheck, FiCopy } from 'react-icons/fi';

import { useTranslation } from '@src/hooks/useTranslation';

type Props = { label: string; read: () => string; iconOnly?: boolean };

export function CopyButton({ label, read, iconOnly }: Props) {
  const { blogTranslation: t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (manual) {
      input.current?.focus();
      input.current?.select();
    }
  }, [manual]);

  async function copy() {
    const value = read();
    if (!value) return;
    clearTimeout(timer.current);
    setCopied(false);
    try {
      await navigator.clipboard.writeText(value);
      setManual('');
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      setManual(value);
    }
  }
  const status = copied ? t.copied : label;
  return (
    <>
      <button
        ref={button}
        type="button"
        className={iconOnly ? 'copy icon-only' : 'copy'}
        aria-label={status}
        title={status}
        onClick={copy}
        data-copied={copied}
      >
        {copied ? (
          <FiCheck aria-hidden size={19} />
        ) : (
          <FiCopy aria-hidden size={18} />
        )}
        {!iconOnly && <span>{status}</span>}
      </button>
      <span className="sr-only" role="status">
        {copied ? t.copied : ''}
      </span>
      {manual && (
        <div className="manual">
          <label>
            <span role="alert">{t.copyError}</span>
            <textarea
              ref={input}
              readOnly
              value={manual}
              onFocus={(event) => event.currentTarget.select()}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setManual('');
              button.current?.focus();
            }}
          >
            {t.close}
          </button>
        </div>
      )}
    </>
  );
}
