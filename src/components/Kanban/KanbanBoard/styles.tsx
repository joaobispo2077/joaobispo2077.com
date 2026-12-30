import styled from '@emotion/styled';

export const Container = styled.section`
  display: flex;
  padding: 30px 0;
  height: 100%;
  width: 100%;
  overflow-x: auto;

  gap: 4px;

  @media (min-width: 1300px) {
    justify-content: safe center;
  }
`;
