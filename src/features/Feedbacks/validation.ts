export type FeedbackSubmission = {
  email: string;
  feedback: string;
  linkedIn?: string;
  github?: string;
  fullName: string;
  company: string;
  year: number;
  consent: true;
};

export type FeedbacksProps = {
  /** Resolve on acceptance. Reject to offer retry without losing the draft. */
  onSubmit: (feedback: FeedbackSubmission) => Promise<void>;
};

export const initialDraft = {
  email: '',
  feedback: '',
  linkedIn: '',
  github: '',
  fullName: '',
  company: '',
  year: '',
  consent: false,
};

export type Draft = typeof initialDraft;
export type Errors = Partial<Record<keyof Draft, string>>;

function profileUrl(value: string, site: 'linkedIn' | 'github') {
  const raw = value.trim();
  if (!raw || /[\s\\]/.test(raw)) return;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    if (url.username || url.password || url.port) return;
    const { hostname, pathname } = url;
    if (site === 'github') {
      if (!/^(www\.)?github\.com$/.test(hostname)) return;
      if (!/^\/(?!.*--)[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?\/?$/i.test(pathname))
        return;
    } else {
      if (!/^((www|[a-z]{2})\.)?linkedin\.com$/.test(hostname)) return;
      if (!/^\/in\/[a-z\d_-]+\/?$/i.test(pathname)) return;
    }
    return 'https://' + hostname + pathname;
  } catch {
    return;
  }
}

export function validate(draft: Draft, firstStep: boolean) {
  const errors: Errors = {};
  const email = draft.email.trim();
  const feedback = draft.feedback.trim();
  const linkedIn = profileUrl(draft.linkedIn, 'linkedIn');
  const github = profileUrl(draft.github, 'github');
  const fullName = draft.fullName.trim();
  const company = draft.company.trim();
  const year = Number(draft.year);
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))
    errors.email = 'Enter a valid email address.';
  if (!feedback) errors.feedback = 'Write your feedback.';
  if (!draft.linkedIn.trim() && !draft.github.trim())
    errors.linkedIn = 'Add at least one profile link.';
  if (draft.linkedIn.trim() && !linkedIn)
    errors.linkedIn =
      'Use a LinkedIn profile such as linkedin.com/in/your-name.';
  if (draft.github.trim() && !github)
    errors.github = 'Use a GitHub profile such as github.com/your-username.';
  if (!firstStep) {
    if (!fullName) errors.fullName = 'Enter your full name.';
    if (!company)
      errors.company = 'Enter the company where we worked together.';
    const now = new Date().getFullYear();
    if (!/^\d{4}$/.test(draft.year) || year < 1900 || year > now)
      errors.year = 'Enter a year from 1900 to ' + now + '.';
    if (!draft.consent)
      errors.consent = 'Confirm your permission before sending.';
  }
  const submission: FeedbackSubmission | undefined =
    firstStep || Object.keys(errors).length
      ? undefined
      : {
          email,
          feedback,
          fullName,
          company,
          year,
          consent: true,
          ...(linkedIn && { linkedIn }),
          ...(github && { github }),
        };
  return { errors, submission };
}
