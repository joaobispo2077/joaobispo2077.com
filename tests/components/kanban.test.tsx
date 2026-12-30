/** @jest-environment-options {"customExportConditions":["node","node-addons"]} */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import { KanbanBoard } from '@src/components/Kanban';

let mockLocale = 'en-us';
jest.mock('@src/hooks/useTranslation', () => ({
  useTranslation: () => ({ locale: mockLocale }),
}));

const statuses = [
  {
    id: 'todo',
    title: 'Tasks',
    cards: [
      {
        id: 'test',
        content: 'Review quality gates',
        labels: ['#36a'],
        user: '/avatar.png',
      },
    ],
  },
  { id: 'done', title: 'Done', cards: [] },
];

describe('Roadmap board', () => {
  it.each([
    ['en-us', 'Press Space'],
    ['pt-br', 'Pressione espaço'],
  ])(
    'exposes a named keyboard handle with %s instructions',
    async (locale, instructions) => {
      mockLocale = locale;
      render(<KanbanBoard taskStatuses={statuses} />);

      const todo = within(screen.getByRole('region', { name: 'Tasks' }));
      const handle = todo.getByRole('button', { name: 'Review quality gates' });
      await waitFor(() =>
        expect(handle).toHaveAccessibleDescription(
          expect.stringContaining(instructions),
        ),
      );
      expect(handle).toBeEnabled();
      const done = within(screen.getByRole('region', { name: 'Done' }));
      expect(done.getByRole('list')).toBeEmptyDOMElement();
    },
  );

  it('updates the board when the CMS supplies new tasks and statuses', () => {
    const { rerender } = render(<KanbanBoard taskStatuses={statuses} />);
    const updated = [
      { id: 'todo', title: 'Tasks', cards: [] },
      {
        id: 'paused',
        title: 'Paused',
        cards: [{ id: 'note', content: 'Update docs' }],
      },
    ];
    rerender(<KanbanBoard taskStatuses={updated} />);

    const paused = within(screen.getByRole('region', { name: 'Paused' }));
    expect(paused.getByRole('button', { name: 'Update docs' })).toBeEnabled();
    expect(screen.queryByText('Review quality gates')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Done' }),
    ).not.toBeInTheDocument();
  });
  it.each([
    {
      locale: 'en-us',
      code: 'Space',
      destination: 'Done',
      announcement: 'Dropped Review quality gates in Done.',
    },
    {
      locale: 'pt-br',
      code: 'Escape',
      destination: 'Tasks',
      announcement: 'Movimento cancelado.',
    },
  ])(
    'keeps keyboard focus when finishing a move with $code',
    async ({ locale, code, destination, announcement }) => {
      mockLocale = locale;

      // JSDOM has no layout or Web Animations. Supply a stationary, reduced-motion
      // viewport with two non-overlapping columns for the real keyboard sensor.
      class Observer {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      Object.assign(window, {
        ResizeObserver: Observer,
        IntersectionObserver: Observer,
        matchMedia: () => ({ matches: true }),
      });
      document.getAnimations = () => [];
      Element.prototype.getAnimations = () => [];
      const bounds = jest
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          const column = this.closest('[data-column]');
          if (!column) return new DOMRect(0, 0, 480, 400);
          const x = column.getAttribute('data-column') === '0' ? 20 : 230;
          return new DOMRect(x, 60, 200, 84);
        });
      try {
        render(<KanbanBoard taskStatuses={statuses} />);
        const name = 'Review quality gates';
        const handle = screen.getByRole('button', { name });
        await waitFor(() => expect(handle).toHaveAccessibleDescription());
        handle.focus();
        fireEvent.keyDown(handle, { key: ' ', code: 'Space' });
        await waitFor(() =>
          expect(handle).toHaveAttribute('aria-pressed', 'true'),
        );
        fireEvent.keyDown(handle, { key: 'ArrowRight', code: 'ArrowRight' });
        const done = within(screen.getByRole('region', { name: 'Done' }));
        const moved = await done.findByRole('button', { name });
        await waitFor(() => expect(moved).toHaveFocus());

        fireEvent.keyDown(moved, { key: code === 'Space' ? ' ' : code, code });
        const target = within(
          screen.getByRole('region', { name: destination }),
        );
        await waitFor(() => {
          const card = target.getByRole('button', { name });
          expect(card).toHaveFocus();
          expect(card).toHaveAttribute('aria-pressed', 'false');
          expect(screen.getByRole('status')).toHaveTextContent(announcement);
        });
      } finally {
        bounds.mockRestore();
      }
    },
  );
});
