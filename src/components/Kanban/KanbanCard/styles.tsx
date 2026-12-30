import styled from '@emotion/styled';

export const Container = styled.li`
  position: relative;
  background: #fff;
  border-radius: 5px;
  margin-bottom: 10px;
  box-shadow: 0 1px 4px 0 rgba(192, 208, 230, 0.8);
  border-top: 20px solid rgba(230, 236, 245, 0.5);
  color: #1a202c;

  .drag-handle {
    display: block;
    width: 100%;
    padding: 15px;
    cursor: grab;
    font-weight: 500;
    line-height: 20px;
    text-align: left;
    overflow-wrap: anywhere;
  }

  &[data-dragging='true'] .drag-handle {
    cursor: grabbing;
  }

  .drag-handle:focus-visible {
    outline: 2px solid #3b5bfd;
    outline-offset: -3px;
  }

  .labels {
    position: absolute;
    top: -14px;
    left: 15px;
    display: flex;
    gap: 4px;
  }

  img {
    width: 24px;
    height: 24px;
    border-radius: 2px;
    margin-top: 5px;
  }
`;

export const Label = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: ${(props) => props.color};
`;
