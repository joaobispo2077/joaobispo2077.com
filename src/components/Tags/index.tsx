import { FunctionComponent } from 'react';

import { Flex, FlexProps, Tag } from '@chakra-ui/react';

export type TagsProps = {
  tags?: string[];
} & FlexProps;

export const Tags: FunctionComponent<TagsProps> = ({ tags = [], ...rest }) => {
  return (
    <Flex
      width="100%"
      height="auto"
      gap=".75rem"
      flexWrap={'wrap'}
      marginTop="1rem"
      {...rest}
    >
      {tags.map((tag) => (
        <Tag.Root
          size="md"
          key={tag}
          variant="solid"
          background="rgba(255, 255, 255, .36)"
          minHeight="1.5rem"
          px={2}
          fontSize="sm"
          borderRadius="md"
          color="brand.primary"
          textTransform="lowercase"
        >
          <Tag.Label>{tag}</Tag.Label>
        </Tag.Root>
      ))}
    </Flex>
  );
};
