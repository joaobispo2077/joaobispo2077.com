import { Box, type BoxProps } from '@chakra-ui/react';
import NextImage, { type ImageProps } from 'next/image';

type Props = ImageProps &
  Pick<BoxProps, 'flex' | 'flexShrink' | 'maxWidth' | 'borderRadius'>;

export function Image({
  flex,
  flexShrink,
  maxWidth = '120px',
  borderRadius,
  ...image
}: Props) {
  return (
    <Box
      asChild
      h="auto"
      maxW={maxWidth}
      borderRadius={borderRadius}
      flex={flex}
      flexShrink={flexShrink}
    >
      <NextImage {...image} alt={image.alt} />
    </Box>
  );
}
