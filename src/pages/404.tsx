import Head from 'next/head';
import NextLink from 'next/link';
import { FiArrowLeft, FiArrowUpRight } from 'react-icons/fi';

import { useTranslation } from '@src/hooks/useTranslation';
import styles from '@src/styles/pages/not-found.module.css';

const planets = [
  'Sun',
  'Mercury',
  'Venus',
  'Earth',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
] as const;

function Illustration({ name }: { name: (typeof planets)[number] | 'Marvin' }) {
  const src = `/assets/images/404/${name}`;

  return (
    <picture className={styles[name]}>
      <source
        media="(max-width: 949px)"
        srcSet={`${src}-mobile.webp`}
        type="image/webp"
      />
      <img
        src={`${src}.webp`}
        alt=""
        fetchPriority={name === 'Marvin' ? 'high' : undefined}
      />
    </picture>
  );
}

export default function NotFoundPage() {
  const { locale, notFoundTranslation: copy } = useTranslation();

  return (
    <>
      <Head>
        <title>{`404 · ${copy.title} | João Bispo`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div aria-hidden="true" className={styles.sky}>
        <div className={styles.twinkles}>
          <span />
          <span />
          <span />
          <span />
        </div>
        {planets.map((name) => (
          <Illustration key={name} name={name} />
        ))}
      </div>
      <main className={styles.page}>
        <div className={styles.copy}>
          <h1>
            <span className={styles.code}>404</span>
            {copy.heading}
          </h1>
          <p>{copy.description}</p>
          <div className={styles.actions}>
            <NextLink href="/" locale={locale} className={styles.home}>
              <FiArrowLeft aria-hidden />
              {copy.home}
            </NextLink>
            <NextLink
              href="/blog/posts"
              locale={locale}
              className={styles.blog}
            >
              {copy.blog}
              <FiArrowUpRight aria-hidden />
            </NextLink>
          </div>
        </div>
        <Illustration name="Marvin" />
      </main>
    </>
  );
}
