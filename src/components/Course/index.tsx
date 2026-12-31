import { Experience, type ExperienceDates } from '@src/components/Experience';

export type CourseProps = ExperienceDates & {
  title: string;
  institution: string;
  degree?: string | null;
  location?: string | null;
};

export function Course({
  institution,
  title,
  degree,
  website,
  startedAt,
  endedAt,
  time,
}: CourseProps) {
  return (
    <Experience
      title={title}
      organization={institution}
      degree={degree}
      website={website}
      startedAt={startedAt}
      endedAt={endedAt}
      time={time}
    />
  );
}
