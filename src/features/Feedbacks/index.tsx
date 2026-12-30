import { useRef, useState, type MouseEventHandler } from 'react';

import {
  Box,
  Button,
  CloseButton,
  Dialog,
  Flex,
  Heading,
  HStack,
  Icon,
  Portal,
  SimpleGrid,
  Text,
} from '@chakra-ui/react';
import { FiArrowRight, FiMessageSquare, FiPlus } from 'react-icons/fi';

import { FeedbackForm } from './FeedbackForm';
import testimonials from './testimonials.json';
import { FeedbacksProps } from './validation';

export { testimonials };
export type { FeedbackSubmission, FeedbacksProps } from './validation';

type Testimonial = (typeof testimonials)[number];

const accent = '#CDBAFF';
const secondary = '#B8C0CA';
const border = '1px solid #34313C';

function FeedbackCard({
  item,
  onOpen,
}: {
  item: Testimonial;
  onOpen: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <Flex
      as="article"
      position="relative"
      direction="column"
      gap={5}
      p={5}
      border={border}
      borderRadius="10px"
      bg="#141218"
      _hover={{ borderColor: accent }}
      _focusWithin={{ outline: '2px solid ' + accent, outlineOffset: '3px' }}
    >
      <HStack align="start" gap={3}>
        <Flex
          aria-hidden="true"
          align="center"
          justify="center"
          bg="#2A2540"
          boxSize={10}
          flexShrink={0}
          borderRadius="full"
          color={accent}
          fontSize="sm"
          fontWeight="bold"
        >
          {item.name
            .split(' ')
            .slice(0, 2)
            .map((word) => word[0])
            .join('')}
        </Flex>
        <Box>
          <Heading as="h2" fontSize="lg" lineHeight="24px" fontWeight="bold">
            {item.name}
          </Heading>
          <Text color={secondary} mt={1} fontSize="sm">
            {item.date}
          </Text>
        </Box>
      </HStack>
      <Text color={secondary} fontSize="15px" lineHeight="23px">
        {item.excerpt}
      </Text>
      <Button
        unstyled
        mt="auto"
        pt={2}
        minH="44px"
        borderTop={border}
        borderRadius={0}
        display="flex"
        justifyContent="space-between"
        position="static"
        color={accent}
        fontSize="sm"
        fontWeight="bold"
        _after={{ content: '""', position: 'absolute', inset: 0 }}
        aria-label={'Read full feedback from ' + item.name}
        aria-haspopup="dialog"
        onClick={onOpen}
      >
        Read full feedback
        <Icon
          as={FiArrowRight}
          bg="#25243A"
          p={2}
          boxSize={9}
          borderRadius="md"
        />
      </Button>
    </Flex>
  );
}

function FeedbackDetails({ item }: { item: Testimonial }) {
  const english = useRef<HTMLHeadingElement>(null);
  const portuguese = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <Dialog.Header pe={14}>
        <Box>
          <Dialog.Title>{item.name}</Dialog.Title>
          <Text fontSize="sm" color={secondary} fontWeight="normal">
            {item.date}
          </Text>
        </Box>
      </Dialog.Header>
      <Dialog.CloseTrigger asChild>
        <CloseButton aria-label="Close" minW="44px" />
      </Dialog.CloseTrigger>
      <Dialog.Body
        pb={6}
        whiteSpace="pre-line"
        lineHeight="1.7"
        overflowWrap="anywhere"
      >
        <HStack mb={5} flexWrap="wrap">
          <Button
            variant="outline"
            borderColor="#7688A7"
            onClick={() => english.current?.focus()}
          >
            English
          </Button>
          <Button
            variant="outline"
            borderColor="#7688A7"
            onClick={() => portuguese.current?.focus()}
          >
            Portuguese
          </Button>
        </HStack>
        <Heading
          as="h2"
          size="md"
          mb={3}
          tabIndex={-1}
          ref={english}
          color={accent}
        >
          English translation
        </Heading>
        <Text lang="en">{item.translation}</Text>
        <Heading
          as="h2"
          size="md"
          my={3}
          pt={4}
          tabIndex={-1}
          ref={portuguese}
          color={accent}
          borderTop={border}
        >
          Original · Portuguese
        </Heading>
        <Text lang="pt-BR">{item.comment}</Text>
      </Dialog.Body>
    </>
  );
}

export function Feedbacks({ onSubmit }: FeedbacksProps) {
  const [active, setActive] = useState<Testimonial | 'add' | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const show = (button: HTMLButtonElement, item: Testimonial | 'add') => {
    opener.current = button;
    setActive(item);
  };
  const close = () => setActive(null);
  return (
    <Box as="main" lang="en" color="brand.primary" pt={[4, 8]} px={4} pb={8}>
      <Heading
        as="h1"
        fontSize="48px"
        fontWeight="bold"
        lineHeight="1.15"
        w="fit-content"
        bgImage="linear-gradient(to right, #C4A7FF, #FF9EC9)"
        bgClip="text"
      >
        Feedbacks
      </Heading>
      <Flex mt={5} mb={5} align="center" gap={4} flexWrap="wrap">
        <Text
          fontSize="xl"
          color="brand.secondary"
          maxW={{ base: '24ch', sm: 'none' }}
        >
          What people have shared about my work.
        </Text>
        <Button
          ml="auto"
          minH="44px"
          fontSize="sm"
          color={accent}
          bg="#242039"
          border="1px solid #4D416E"
          _hover={{ bg: '#342F51' }}
          _active={{ bg: '#40395E' }}
          aria-haspopup="dialog"
          onClick={(event) => show(event.currentTarget, 'add')}
        >
          <Box as="span" position="relative">
            <Icon as={FiMessageSquare} boxSize={5} />
            <Icon
              as={FiPlus}
              position="absolute"
              top="3px"
              left="4px"
              boxSize={3}
            />
          </Box>
          Add feedback
        </Button>
      </Flex>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={5}>
        {testimonials.map((item) => (
          <FeedbackCard
            key={item.name}
            item={item}
            onOpen={(event) => show(event.currentTarget, item)}
          />
        ))}
      </SimpleGrid>
      <Dialog.Root
        open={!!active}
        finalFocusEl={() => opener.current}
        onOpenChange={({ open }) => {
          if (!open) close();
        }}
        closeOnInteractOutside={active !== 'add'}
        placement="center"
        scrollBehavior="inside"
        motionPreset="none"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content
              className="dark"
              lang="en"
              my={3}
              maxW="638px"
              w="calc(100% - 24px)"
              maxH="calc(100dvh - 24px)"
              bg="#121721"
              color="#F2F5FA"
              border="1px solid #343D4F"
              borderRadius="14px"
              css={{ '& button': { minH: '44px' } }}
            >
              {active === 'add' ? (
                <FeedbackForm onSubmit={onSubmit} onClose={close} />
              ) : (
                active && <FeedbackDetails item={active} />
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Box>
  );
}
