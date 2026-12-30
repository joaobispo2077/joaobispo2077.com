import { useEffect } from 'react';

import { useSortable } from '@dnd-kit/react/sortable';

import { Container, Label } from './styles';

export interface KanbanCardData {
  id: string;
  content: string;
  labels?: string[];
  user?: string;
}

interface KanbanCardItemProps {
  card: KanbanCardData;
  index: number;
  group: string;
  column: string;
}

export function KanbanCard({
  card,
  index,
  group,
  column,
}: KanbanCardItemProps) {
  const { ref, handleRef, isDragging, sortable } = useSortable({
    id: card.id,
    index,
    group,
    type: 'task',
    accept: 'task',
    data: { title: card.content, column },
  });

  // Reordering moves the handle in the DOM before dnd-kit restores focus at drop.
  useEffect(() => {
    if (
      isDragging &&
      sortable.manager?.dragOperation.activatorEvent instanceof KeyboardEvent
    ) {
      const frame = requestAnimationFrame(() => {
        const handle = sortable.draggable.handle;
        if (handle instanceof HTMLElement)
          handle.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isDragging, sortable, index, group]);

  return (
    <Container ref={ref} data-card={card.id} data-dragging={isDragging}>
      <button ref={handleRef} type="button" className="drag-handle">
        <span aria-hidden="true" className="labels">
          {card.labels?.map((label) => (
            <Label key={label} color={label} />
          ))}
        </span>
        {card.content}
        {card.user && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.user}
            width="24"
            height="24"
            draggable={false}
            alt=""
          />
        )}
      </button>
    </Container>
  );
}
