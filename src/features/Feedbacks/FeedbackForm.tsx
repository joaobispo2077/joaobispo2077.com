import { FormEvent, useEffect, useRef, useState } from 'react';

import {
  Box,
  Button,
  chakra,
  Checkbox,
  CloseButton,
  Dialog,
  Field,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';

import {
  Draft,
  Errors,
  FeedbacksProps,
  initialDraft,
  validate,
} from './validation';

type Step = 'feedback' | 'about' | 'failed' | 'done';

const inputStyle = {
  bg: '#0B1018',
  borderColor: '#7688A7',
  minH: '44px',
  _focusVisible: {
    borderColor: '#D6C4FF',
    outline: '2px solid #D6C4FF',
    outlineOffset: '2px',
  },
  _invalid: { borderColor: '#F17E8B' },
  _placeholder: { color: '#A9B7CD' },
};

const primary = { bg: '#CDBAFF', color: '#221736', _hover: { bg: '#DDCDFF' } };

export function FeedbackForm({
  onSubmit,
  onClose,
}: FeedbacksProps & { onClose: () => void }) {
  const [draft, setDraft] = useState(initialDraft);
  const [step, setStep] = useState<Step>('feedback');
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const first = step === 'feedback';

  useEffect(() => {
    if (status.current) status.current.focus();
    else form.current?.querySelector('input')?.focus();
  }, [step]);

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (Object.keys(errors).length) setErrors(validate(next, first).errors);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const result = validate(draft, first);
    setErrors(result.errors);
    const invalid = Object.keys(result.errors)[0];
    if (invalid) {
      form.current
        ?.querySelector<HTMLInputElement>('[name="' + invalid + '"]')
        ?.focus();
      return;
    }
    if (!result.submission) {
      setStep('about');
      return;
    }
    setSending(true);
    try {
      await onSubmit(result.submission);
      setDraft(initialDraft);
      setStep('done');
    } catch {
      setStep('failed');
    } finally {
      setSending(false);
    }
  }

  function field(
    name: Exclude<keyof Draft, 'consent'>,
    label: string,
    placeholder = '',
    autoComplete = 'off',
  ) {
    const props = {
      ...inputStyle,
      name,
      'data-autofocus':
        name === 'email' || name === 'fullName' ? '' : undefined,
      value: draft[name],
      placeholder,
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => change(name, event.target.value),
    };
    const profile = name === 'github' || name === 'linkedIn';
    return (
      <Field.Root
        invalid={!!errors[name]}
        required={!profile}
        readOnly={sending}
      >
        <Field.Label mb={1} fontSize="sm" fontWeight="bold">
          {label}
          <Field.RequiredIndicator color="#FFB3B9" />
        </Field.Label>
        {name === 'feedback' ? (
          <Textarea {...props} rows={3} />
        ) : (
          <Input
            {...props}
            type={name === 'email' ? 'email' : 'text'}
            autoComplete={autoComplete}
            inputMode={
              name === 'year' ? 'numeric' : profile ? 'url' : undefined
            }
            autoCapitalize={profile ? 'none' : undefined}
          />
        )}
        <Field.ErrorText color="#FFB3B9">{errors[name]}</Field.ErrorText>
      </Field.Root>
    );
  }

  if (step === 'done' || step === 'failed') {
    const done = step === 'done';
    return (
      <>
        <Dialog.Header pr={14}>
          <Dialog.Title>
            {done ? 'Feedback received' : 'We couldn’t send your feedback.'}
          </Dialog.Title>
        </Dialog.Header>
        <Dialog.CloseTrigger asChild>
          <CloseButton disabled={sending} aria-label="Close" minW="44px" />
        </Dialog.CloseTrigger>
        <Dialog.Body>
          <Box ref={status} tabIndex={-1} role={done ? 'status' : 'alert'}>
            {done
              ? 'Thanks for sharing what it was like to work with me.'
              : 'Your answers are still here. Please try again.'}
          </Box>
        </Dialog.Body>
        <Dialog.Footer gap={3} flexWrap="wrap">
          {done ? (
            <Button {...primary} onClick={onClose}>
              Back to Feedbacks
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                borderColor="#7688A7"
                disabled={sending}
                onClick={() => setStep('about')}
              >
                Review details
              </Button>
              <Button {...primary} loading={sending} onClick={send}>
                Try again
              </Button>
            </>
          )}
        </Dialog.Footer>
      </>
    );
  }

  return (
    <>
      <Dialog.Header
        pe={14}
        borderBottom="1px solid #343D4F"
        flexDir="column"
        gap={1}
        py={4}
      >
        <Dialog.Title>Add feedback</Dialog.Title>
        <Text
          fontSize="sm"
          fontWeight="normal"
          color="#C3CDDD"
          aria-live="polite"
        >
          {first ? 'Step 1 of 2 · Your feedback' : 'Step 2 of 2 · About you'}
        </Text>
      </Dialog.Header>
      <Dialog.CloseTrigger asChild>
        <CloseButton disabled={sending} aria-label="Close" minW="44px" />
      </Dialog.CloseTrigger>
      <chakra.form
        ref={form}
        noValidate
        onSubmit={send}
        display="flex"
        flexDir="column"
        minH={0}
      >
        <Dialog.Body key={step} py={4}>
          <Stack gap={4}>
            {first ? (
              <>
                <Text fontSize="sm" color="#C3CDDD">
                  Your email and profile links stay private.
                </Text>
                {field('email', 'Email', 'name@example.com', 'email')}
                {field(
                  'feedback',
                  'Feedback',
                  'What was it like to work with me?',
                )}
                <Box as="fieldset" minW={0}>
                  <Text as="legend" fontWeight="bold">
                    Profile links
                  </Text>
                  <Text fontSize="sm" mb={3} color="#C3CDDD">
                    Add a LinkedIn or GitHub profile, or both.
                  </Text>
                  <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                    {field('linkedIn', 'LinkedIn', 'linkedin.com/in/your-name')}
                    {field('github', 'GitHub', 'github.com/your-username')}
                  </SimpleGrid>
                </Box>
              </>
            ) : (
              <>
                <Text color="#95EBCF" fontSize="sm">
                  {draft.linkedIn.trim() && draft.github.trim()
                    ? 'LinkedIn and GitHub links accepted.'
                    : draft.linkedIn.trim()
                      ? 'LinkedIn link accepted.'
                      : 'GitHub link accepted.'}
                </Text>
                {field('fullName', 'Full name', '', 'name')}
                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  {field(
                    'company',
                    'Company where we worked together',
                    '',
                    'organization',
                  )}
                  {field('year', 'Last year we worked together', '2023')}
                </SimpleGrid>
                <Field.Root invalid={!!errors.consent} required>
                  <Text fontWeight="bold" fontSize="sm" mb={2}>
                    Consent (required)
                  </Text>
                  <Checkbox.Root
                    name="consent"
                    colorPalette="purple"
                    size="lg"
                    alignItems="start"
                    checked={draft.consent}
                    disabled={sending}
                    onCheckedChange={({ checked }) =>
                      change('consent', checked === true)
                    }
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control
                      borderColor={errors.consent ? '#F17E8B' : '#7688A7'}
                    />
                    <Checkbox.Label fontSize="sm">
                      I agree that João Bispo may email me about this feedback
                      and publish it on his website with my name, company, and
                      the year we last worked together.
                    </Checkbox.Label>
                  </Checkbox.Root>
                  <Field.ErrorText color="#FFB3B9">
                    {errors.consent}
                  </Field.ErrorText>
                </Field.Root>
                <Text color="#C3CDDD" fontSize="sm">
                  Your email and profile links stay private.
                </Text>
              </>
            )}
          </Stack>
        </Dialog.Body>
        <Dialog.Footer borderTop="1px solid #343D4F" gap={3}>
          {!first && (
            <Button
              variant="outline"
              borderColor="#7688A7"
              type="button"
              mr="auto"
              disabled={sending}
              onClick={() => {
                setErrors({});
                setStep('feedback');
              }}
            >
              Back
            </Button>
          )}
          <Button
            {...primary}
            type="submit"
            loading={sending}
            loadingText="Sending"
          >
            {first ? 'Continue' : 'Send feedback'}
          </Button>
        </Dialog.Footer>
      </chakra.form>
    </>
  );
}
