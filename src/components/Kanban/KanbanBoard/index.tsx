import { useRef, useState } from 'react';

import {
  Accessibility,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/dom';
import { move } from '@dnd-kit/helpers';
import { DragDropProvider } from '@dnd-kit/react';

import { useTranslation } from '@src/hooks/useTranslation';

import { KanbanCardList, type KanbanCardListData } from '../KanbanCardList';

import { Container } from './styles';

export type KanbanBoardProps = {
  taskStatuses: KanbanCardListData[];
};

function cardsByStatus(statuses: KanbanCardListData[]) {
  return Object.fromEntries(statuses.map(({ id, cards }) => [id, cards]));
}

function announcements(portuguese: boolean) {
  return Accessibility.configure({
    screenReaderInstructions: {
      draggable: portuguese
        ? 'Pressione espaço para pegar o cartão. Use as setas para mover, espaço para soltar ou Esc para cancelar.'
        : 'Press Space to pick up the card. Use the arrow keys to move, Space to drop or Escape to cancel.',
    },
    announcements: {
      dragstart({ operation: { source } }: DragStartEvent) {
        if (!source) return;
        return portuguese
          ? `Cartão selecionado: ${source.data.title}.`
          : `Picked up ${source.data.title}.`;
      },
      dragover({ operation: { source, target } }: DragOverEvent) {
        if (source?.id === target?.id) return;
        if (target) {
          return target.data.title
            ? `${target.data.column}, ${target.data.title}.`
            : target.data.column;
        }
        return portuguese ? 'Fora do quadro.' : 'Outside the board.';
      },
      dragend({ operation: { source, target }, canceled }: DragEndEvent) {
        if (!target || !source || canceled)
          return portuguese ? 'Movimento cancelado.' : 'Move canceled.';
        return portuguese
          ? `${source.data.title} movido para ${target.data.column}.`
          : `Dropped ${source.data.title} in ${target.data.column}.`;
      },
    },
  });
}

export function KanbanBoard({ taskStatuses }: KanbanBoardProps) {
  const { locale } = useTranslation();
  const [columns, setColumns] = useState(() => cardsByStatus(taskStatuses));
  const [previousStatuses, setPreviousStatuses] = useState(taskStatuses);
  const beforeDrag = useRef(columns);

  // The roadmap is a local playground. New CMS or locale data replaces the draft.
  if (taskStatuses !== previousStatuses) {
    setPreviousStatuses(taskStatuses);
    setColumns(cardsByStatus(taskStatuses));
  }

  return (
    <DragDropProvider
      plugins={(defaults) => [...defaults, announcements(locale === 'pt-br')]}
      onDragStart={() => {
        beforeDrag.current = columns;
      }}
      onDragOver={(event) => {
        setColumns((current) => move(current, event));
      }}
      onDragEnd={({ canceled, operation }, manager) => {
        if (!canceled && operation.target) return;
        setColumns(beforeDrag.current);

        // A keyboard rollback can remount the handle without a drop animation.
        // Resolve it by ID after React has committed the original column.
        const id = operation.source?.id;
        if (id != null && operation.activatorEvent instanceof KeyboardEvent) {
          void manager.renderer.rendering.then(() => {
            const handle = manager.registry.draggables.get(id)?.handle;
            if (handle instanceof HTMLElement)
              handle.focus({ preventScroll: true });
          });
        }
      }}
    >
      <Container>
        {taskStatuses.map((status, index) => (
          <KanbanCardList
            index={index}
            key={status.id}
            cardList={{ ...status, cards: columns[status.id] }}
          />
        ))}
      </Container>
    </DragDropProvider>
  );
}
