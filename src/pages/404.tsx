import { Flex, Heading, Link, Text } from '@chakra-ui/react';
import Head from 'next/head';
import NextLink from 'next/link';

import { useTranslation } from '@src/hooks/useTranslation';

export default function NotFoundPage() {
  const { locale, notFoundTranslation } = useTranslation();

  return (
    <Flex
      as="main"
      minHeight="calc(100vh - 8rem)"
      flexDirection="column"
      justifyContent="center"
      alignItems="flex-start"
      gap="1rem"
      paddingX="1rem"
      color="brand.primary"
    >
      <Head>
        <title>{notFoundTranslation.title} | João Bispo</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Heading
        as="h1"
        fontSize={{ base: '3xl', md: '4xl' }}
        fontWeight="bold"
        lineHeight="shorter"
      >
        {notFoundTranslation.title}
      </Heading>
      <Text>{notFoundTranslation.description}</Text>
      <Link asChild textDecoration="underline">
        <NextLink href="/blog/posts" locale={locale}>
          {notFoundTranslation.blog}
        </NextLink>
      </Link>
    </Flex>
  );
}
