import { render, screen } from '@testing-library/react';

import { Course } from '@src/components/Course';
import { Job } from '@src/components/Job';

const dates = { startedAt: '2020', endedAt: '2022', time: '2 years' };

const job = { ...dates, role: 'Engineer' };

it.each(['Serverless Guru', 'Accenture', 'IBM', 'SaveLivez'])(
  'adds a decorative mark without duplicating the %s link',
  (company) => {
    render(<Job {...job} company={company} website="https://example.org/" />);
    expect(screen.getByRole('link', { name: company })).toHaveAttribute(
      'href',
      'https://example.org/',
    );
    expect(screen.getByRole('listitem').firstElementChild).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  },
);

it.each(['IFSP', 'ETEC'])(
  'retains the degree and title for %s',
  (institution) => {
    render(
      <Course
        {...dates}
        institution={institution}
        title="Redes"
        degree="Técnico"
      />,
    );
    expect(screen.getByRole('listitem')).toHaveAttribute('data-brand');
    expect(screen.getByText('Redes')).toBeVisible();
    expect(screen.getByText('Técnico')).toBeVisible();
  },
);

it('uses a plain link with a safe destination for unknown employers', () => {
  render(<Job {...job} company="New team" website="javascript:bad()" />);
  expect(screen.getByRole('listitem')).not.toHaveAttribute('data-brand');
  expect(screen.getByRole('link', { name: 'New team' })).toHaveAttribute(
    'href',
    'https://www.google.com.br/search?q=new%20team',
  );
});
