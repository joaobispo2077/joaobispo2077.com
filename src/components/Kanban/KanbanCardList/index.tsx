import { useDroppable } from '@dnd-kit/react';

import { KanbanCard, type KanbanCardData } from '../KanbanCard';

import { Container } from './styles';

export interface KanbanCardListData {
  title: string;
  id: string;
  done?: boolean;
  cards: KanbanCardData[];
}

export interface KanbanCardListProps {
  cardList: KanbanCardListData;
  index: number;
}

export function KanbanCardList({ cardList, index }: KanbanCardListProps) {
  const { id, title, cards, done } = cardList;
  // Empty columns must stay reachable, but a specific card wins on overlap.
  const { ref } = useDroppable({
    id,
    accept: 'task',
    collisionPriority: -1,
    data: { column: title },
  });

  return (
    <Container done={done} aria-label={title}>
      <header>
        <h2>{title}</h2>
      </header>
      <ul ref={ref} data-column={index}>
        {cards.map((card, position) => (
          <KanbanCard
            key={card.id}
            index={position}
            card={card}
            group={id}
            column={title}
          />
        ))}
      </ul>
    </Container>
  );
}
