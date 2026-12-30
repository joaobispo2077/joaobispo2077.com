import { FunctionComponent } from 'react';

import { Box, Link } from '@chakra-ui/react';
import NextLink from 'next/link';

import { useTranslation } from '@src/hooks/useTranslation';

import { Navbar } from '../Navigation';

export const Header: FunctionComponent = () => {
  const { locale, navbarTranslation } = useTranslation();

  return (
    <Box
      as="header"
      height="4rem"
      width="100%"
      maxWidth="800px"
      padding="1rem"
      display="flex"
      justifyContent={'space-between'}
      backgroundColor="brand.background"
    >
      <Link
        asChild
        aria-label={`JB ${navbarTranslation.home}`}
        fontSize="2rem"
        fontFamily="heading"
        fontWeight="bold"
        lineHeight="shorter"
        color="brand.primary"
        _hover={{ textDecoration: 'none' }}
      >
        <NextLink href="/" locale={locale}>
          JB
        </NextLink>
      </Link>
      <Navbar />
    </Box>
  );
};
