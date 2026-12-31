import { Box, Flex, Heading, Link, Text } from '@chakra-ui/react';
import Head from 'next/head';
import Image from 'next/image';
import NextLink from 'next/link';
import { FiArrowLeft, FiArrowUpRight } from 'react-icons/fi';

import { useTranslation } from '@src/hooks/useTranslation';

export default function NotFoundPage() {
  const { locale, notFoundTranslation: copy } = useTranslation();

  return (
    <Flex
      as="main"
      minHeight="calc(100svh - 8rem)"
      direction={{ base: 'column-reverse', md: 'row' }}
      align="center"
      justify="center"
      gap={{ base: 3, md: 6 }}
      px="1rem"
      py="2rem"
      color="brand.primary"
    >
      <Head>
        <title>404 · {copy.title} | João Bispo</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Box flex={{ md: 1 }} textAlign={{ base: 'center', md: 'left' }}>
        <Text
          as="span"
          display="inline-block"
          fontSize={{ base: '5rem', md: '7.5rem' }}
          fontWeight={900}
          letterSpacing="-0.055em"
          lineHeight="1"
          backgroundImage="linear-gradient(115deg, #e3ecff, #bca5ff 58%, #9674ff)"
          backgroundClip="text"
          color="transparent"
          css={{ '@media (forced-colors: active)': { color: 'CanvasText' } }}
        >
          404
        </Text>
        <Heading
          as="h1"
          mt={3}
          fontSize={{ base: '2xl', md: '3xl' }}
          lineHeight="shorter"
        >
          {copy.title}
        </Heading>
        <Text
          color="brand.secondary"
          mt={3}
          maxWidth="35ch"
          mx={{ base: 'auto', md: 0 }}
        >
          {copy.description}
        </Text>
        <Flex
          mt={6}
          align="center"
          justify={{ base: 'center', md: 'flex-start' }}
          wrap="wrap"
          columnGap={6}
          rowGap={2}
        >
          <Link
            asChild
            minH="44px"
            px={4}
            borderRadius="md"
            fontWeight="bold"
            bg="#c7baff"
            color="#140d24"
            _hover={{ bg: '#e2dbff' }}
          >
            <NextLink href="/" locale={locale}>
              <FiArrowLeft aria-hidden />
              {copy.home}
            </NextLink>
          </Link>
          <Link
            asChild
            minH="44px"
            color="brand.primary"
            textDecoration="underline"
            textUnderlineOffset="4px"
          >
            <NextLink href="/blog/posts" locale={locale}>
              {copy.blog}
              <FiArrowUpRight aria-hidden />
            </NextLink>
          </Link>
        </Flex>
      </Box>
      <Box
        css={{
          maskImage: 'radial-gradient(ellipse 59% 66% at 41% 34%, black 68%, transparent 100%)',
        }}
        width={{ base: 'min(64vw, 30svh, 18rem)', md: '46%' }}
      >
        <Image
          src="/assets/images/zeon-bell-404.png"
          alt=""
          width={1254}
          height={1254}
          sizes="(max-width: 767px) 64vw, 354px"
          preload
        />
      </Box>
    </Flex>
  );
}
