import styled from '@emotion/styled';

export interface KanbanCardListContainerProps {
  done?: boolean;
}

export const Container = styled.section<KanbanCardListContainerProps>`
  padding: 0 4px;
  height: 100%;
  opacity: ${(props) => (props.done ? 0.8 : 1)};
  flex: 1;
  min-width: 8.75rem;

  & + section {
    border-left: 1px solid rgba(0, 0, 0, 0.05);
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 42px;

    h2 {
      font-weight: 500;
      font-size: 16px;
      overflow-wrap: anywhere;
      padding: 0 10px;
      color: white;
    }
  }

  ul {
    min-height: 2.625rem;
    margin-top: 30px;
    list-style: none;
  }
`;
