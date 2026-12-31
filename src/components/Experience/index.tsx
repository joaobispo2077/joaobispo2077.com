import { getExternalWebsite } from '@src/utils/getExternalWebsite';

import styles from './experience.module.css';

const brands = new Map([
  ['serverless guru', 'guru'],
  ['accenture', 'accenture'],
  ['ibm', 'ibm'],
  ['savelivez', 'savelivez'],
  ['ifsp', 'ifsp'],
  ['etec', 'etec'],
]);

export type ExperienceDates = {
  startedAt: string;
  endedAt: string;
  time?: string;
  website?: string | null;
};

type ExperienceProps = ExperienceDates & {
  title: string;
  organization: string;
  location?: string | null;
  degree?: string | null;
};

export function Experience({
  title,
  organization,
  location,
  degree,
  startedAt,
  endedAt,
  time,
  website,
}: ExperienceProps) {
  const brand = brands.get(organization.trim().toLowerCase());

  return (
    <li className={styles.entry} data-brand={brand}>
      {brand && <span className={styles.mark} aria-hidden="true" />}
      <div className={styles.details}>
        <p className={styles.title}>{title}</p>
        <p>
          <a
            href={getExternalWebsite(website, organization)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {organization}
          </a>
          {(location || degree) && <span className={styles.dot}> • </span>}
          {degree ? <span className={styles.degree}>{degree}</span> : location}
        </p>
        <p className={styles.dates}>
          <span>
            {startedAt} &mdash; {endedAt}
          </span>
          {time && <span className={styles.duration}>{time}</span>}
        </p>
      </div>
    </li>
  );
}
