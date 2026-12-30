import type { ReactNode } from 'react';

import { Box, Heading, Text } from '@chakra-ui/react';

const placeholder = (
  <>
    <strong>Lorem ipsum dolor sit amet,</strong> consectetur adipiscing elit.
    Sed do eiusmod tempor incididunt ut labore et{' '}
    <strong>dolore magna aliqua.</strong>{' '}
    <strong>Ut enim ad minim veniam,</strong> quis nostrud exercitation ullamco
    laboris nisi ut aliquip ex ea <strong>commodo consequat.</strong>{' '}
    <strong>Duis aute irure dolor</strong> in reprehenderit in voluptate velit
    esse cillum dolore eu fugiat <strong>nulla pariatur.</strong> Excepteur sint
    occaecat cupidatat non proident, <strong>sunt in culpa</strong> qui officia
    deserunt mollit <strong>anim id est laborum.</strong> Curabitur pretium
    tincidunt lacus. <strong>Nulla gravida orci a odio.</strong> Nullam varius,
    turpis et commodo pharetra, est eros bibendum elit,{' '}
    <strong>nec luctus magna</strong> felis sollicitudin mauris.{' '}
    <strong>Integer in mauris</strong> eu nibh euismod gravida. Duis ac tellus
    et risus vulputate vehicula. <strong>Donec lobortis risus a elit.</strong>{' '}
    Etiam tempor.
  </>
);

type ThinkProps = {
  locale?: string;
  title?: string;
  children?: ReactNode;
  signature?: string;
};

export const Think = ({
  locale = 'en-us',
  title = 'Lorem ipsum.',
  children = placeholder,
  signature = 'Lorem ipsum',
}: ThinkProps) => (
  <Box
    as="main"
    aria-label={locale.toLowerCase() === 'pt-br' ? 'Reflexões' : 'Think'}
    minH="calc(100vh - 8rem)"
    px={4}
    pt={{ base: 4, md: 8 }}
    pb={8}
    color="brand.secondary"
    overflowWrap="anywhere"
  >
    <Heading
      as="h1"
      w="fit-content"
      lineHeight={1.2}
      fontWeight="bold"
      fontSize="clamp(2.5rem, 13vw, 3rem)"
      bgImage="linear-gradient(to right, #58E9DA, #C1F887)"
      bgClip="text"
    >
      {title}
    </Heading>
    <Text
      mt={{ base: 4, md: 7 }}
      fontSize={{ base: 'lg', md: 'xl' }}
      lineHeight={{ base: '2rem', md: '2.25rem' }}
      css={{ '& strong': { color: 'brand.primary', fontWeight: 600 } }}
    >
      {children}
    </Text>
    {signature && (
      <Text fontStyle="italic" mt={7} fontSize={{ base: 'lg', md: 'xl' }}>
        — {signature}
      </Text>
    )}
  </Box>
);
