import { Box, Flex, Grid, Heading, Icon, Link, Text } from '@chakra-ui/react';
import { FiArrowUpRight, FiCamera, FiMonitor } from 'react-icons/fi';

import { EquipmentGroup, getEquipment } from './equipment';

export { getEquipment };
export type { EquipmentGroup };

const linkStyle = {
  color: 'brand.cyan',
  display: 'inline-flex',
  textDecoration: 'none',
  minH: '44px',
  alignItems: 'center',
  _hover: { color: 'brand.primary', textDecoration: 'underline' },
  _focusVisible: { outline: '2px solid', outlineOffset: '2px' },
} as const;

type CardProps = { group: EquipmentGroup; pt: boolean };

const StoreLinks = ({ group, pt }: CardProps) => {
  const stores = group.stores?.filter((store) =>
    store.href?.startsWith('https://'),
  );
  if (!stores?.length) return null;

  const noteId = group.id + '-commission';
  return (
    <Box mt={5}>
      <Flex
        wrap="wrap"
        gap={1}
        justify="space-between"
        color="#A7B2C3"
        fontSize="sm"
        mb={1}
      >
        <Text fontWeight="bold">Links</Text>
        {stores.some((store) => store.sponsored) && (
          <Text id={noteId}>
            {pt ? 'Posso receber uma comissão.' : 'I may earn a commission.'}
          </Text>
        )}
      </Flex>
      <Flex wrap="wrap" gap={2}>
        {stores.map(({ name, href, sponsored }) => (
          <Link
            key={name}
            {...linkStyle}
            href={href}
            aria-label={name + ' · ' + group.description}
            aria-describedby={sponsored ? noteId : undefined}
            rel={sponsored ? 'sponsored' : undefined}
            justifyContent="space-between"
            gap={2}
            minW="8.5rem"
            px={3}
            fontSize="sm"
            fontWeight="bold"
            bg="#202634"
            border="1px solid #41546C"
            rounded="md"
          >
            {name}
            <Icon as={FiArrowUpRight} aria-hidden />
          </Link>
        ))}
      </Flex>
    </Box>
  );
};

const EquipmentCard = ({ group, pt }: CardProps) => {
  const kit = group.kind === 'kit';
  const labels = pt
    ? { collection: 'Coleção', product: 'Produto' }
    : { collection: 'Collection', product: 'Product' };
  return (
    <Box
      as="section"
      id={group.id}
      tabIndex={-1}
      aria-labelledby={group.id + '-title'}
      scrollMarginTop={4}
      gridColumn={kit ? '1 / -1' : undefined}
      bg="#141218"
      border="1px solid #34313C"
      rounded="10px"
      p={5}
      minW={0}
    >
      <Flex
        direction={{ base: 'column', md: kit ? 'row' : 'column' }}
        align={{ base: 'start', md: kit ? 'center' : 'start' }}
        gap={4}
        borderBottom="1px solid #34313C"
        pb={{ base: 1, md: kit ? 5 : 1 }}
      >
        <Flex
          boxSize={10}
          align="center"
          justify="center"
          bg="#1B3036"
          color="brand.cyan"
          border="1px solid #304852"
          flexShrink={0}
          rounded="lg"
        >
          <Icon as={kit ? FiCamera : FiMonitor} boxSize={5} aria-hidden />
        </Flex>
        <Heading
          id={group.id + '-title'}
          as="h2"
          fontSize="xl"
          fontWeight="bold"
          lineHeight="1.4"
          color="brand.primary"
          textWrap="balance"
        >
          {group.title}:{' '}
          <Box as="span" display={kit ? 'inline' : 'block'}>
            {group.description}
          </Box>
        </Heading>
      </Flex>
      <Grid
        as="ul"
        listStyleType="disc"
        pl={4}
        mt={3}
        rowGap={kit ? 3 : '0.9375rem'}
        columnGap={12}
        autoFlow={{ md: kit ? 'column' : 'row' }}
        templateColumns={kit ? { md: 'repeat(2, minmax(0, 1fr))' } : undefined}
        templateRows={
          kit && group.items.length
            ? { md: `repeat(${Math.ceil(group.items.length / 2)}, auto)` }
            : undefined
        }
        color="#B8C0CA"
        fontSize="0.9375rem"
        lineHeight="1.375rem"
        css={{
          '& li': { textWrap: 'balance' },
          '& li::marker': { color: 'brand.cyan' },
        }}
      >
        {group.items.map((item) => {
          const name = typeof item === 'string' ? item : item.name;
          return (
            <li key={name}>
              {typeof item === 'string' ||
              !item.href?.startsWith('https://') ? (
                name
              ) : (
                <Link
                  {...linkStyle}
                  href={item.href}
                  w="full"
                  gap={3}
                  justifyContent="space-between"
                  lineHeight="1.25rem"
                >
                  <Box
                    as="span"
                    textDecoration="underline"
                    textUnderlineOffset="2px"
                  >
                    {name}
                  </Box>
                  <Flex
                    as="span"
                    align="center"
                    flexShrink={0}
                    gap={1}
                    color="#A7B2C3"
                    fontSize="sm"
                  >
                    {labels[item.destination]}
                    <Icon as={FiArrowUpRight} color="brand.cyan" aria-hidden />
                  </Flex>
                </Link>
              )}
            </li>
          );
        })}
      </Grid>
      <StoreLinks group={group} pt={pt} />
    </Box>
  );
};

type UsesProps = { locale?: string; groups?: EquipmentGroup[] };

export const Uses = ({
  locale = 'en-us',
  groups = getEquipment(locale),
}: UsesProps) => {
  const pt = locale.toLowerCase() === 'pt-br';
  return (
    <Box
      as="main"
      minH="calc(100vh - 8rem)"
      px={4}
      pt={{ base: 4, md: 8 }}
      pb={8}
      overflowWrap="anywhere"
    >
      <Heading
        as="h1"
        w="fit-content"
        fontSize="3rem"
        lineHeight={1.2}
        fontWeight="bold"
        bgImage="linear-gradient(to right, #96F4C7, #69BCFF)"
        bgClip="text"
      >
        {pt ? 'O que uso' : 'Uses'}
      </Heading>
      <Text
        mt={{ base: 3, md: 5 }}
        fontSize="xl"
        color="brand.secondary"
        textWrap="balance"
      >
        {pt
          ? 'Os equipamentos que uso para jogar, trabalhar e filmar.'
          : 'The gear I use for gaming, work, and filming.'}
      </Text>
      <Flex
        as="nav"
        aria-label={pt ? 'Equipamentos' : 'Equipment'}
        display={{ base: 'flex', md: 'none' }}
        mt={3}
        columnGap={5}
        wrap="wrap"
      >
        {groups.map(({ id, shortcut }) => (
          <Link
            key={id}
            {...linkStyle}
            minW="min(21vw, 5.5rem)"
            href={'#' + id}
            textDecoration="underline"
          >
            {shortcut}
          </Link>
        ))}
      </Flex>
      <Grid
        templateColumns={{ md: 'repeat(2, minmax(0, 1fr))' }}
        mt={{ base: 4, md: 7 }}
        gap={5}
      >
        {groups.map((group) => (
          <EquipmentCard group={group} pt={pt} key={group.id} />
        ))}
      </Grid>
    </Box>
  );
};
