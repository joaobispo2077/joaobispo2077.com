import { Experience, type ExperienceDates } from '@src/components/Experience';

export type JobProps = ExperienceDates & {
  role: string;
  company: string;
  contract?: string | null;
  location?: string | null;
};

export function Job({
  role,
  company,
  location = 'Remote',
  website,
  startedAt,
  endedAt,
  time,
}: JobProps) {
  return (
    <Experience
      title={role}
      organization={company}
      location={location}
      website={website}
      startedAt={startedAt}
      endedAt={endedAt}
      time={time}
    />
  );
}
