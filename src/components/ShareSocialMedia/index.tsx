import { FunctionComponent, useRef, useState } from 'react';

import {
  Button,
  CloseButton,
  Dialog,
  Flex,
  IconButton,
  Input,
  Portal,
  Text,
  Toast,
  Toaster,
  createToaster,
} from '@chakra-ui/react';
import { FiLinkedin, FiTwitter, FiMail, FiFacebook } from 'react-icons/fi';
import {
  FaWhatsapp,
  FaTelegramPlane,
  FaPinterest,
  FaRedditAlien,
} from 'react-icons/fa';

import { Gtag } from '@src/services/Gtag';
import { useTranslation } from '@src/hooks/useTranslation';

const toaster = createToaster({ placement: 'bottom-start', max: 1 });

export type ShareSocialMediaModalProps = {
  isOpen: boolean;
  onClose: () => void;
  content: string;
};

export type OnShareSocialMediaProps = {
  socialmedia: string;
  content: string;
};

export const ShareSocialMediaModal: FunctionComponent<
  ShareSocialMediaModalProps
> = ({ isOpen, onClose, content }) => {
  const { socialMediaSharingArticleTranslation, blogTranslation } =
    useTranslation();
  const [copyFailed, setCopyFailed] = useState(false);
  const copyAttempt = useRef(0);
  const encodedContent = encodeURIComponent(content);

  const socialmedias = [
    {
      name: 'LinkedIn',
      icon: FiLinkedin,
      link: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedContent}`,
      color: '#0A66C2',
    },
    {
      name: 'WhatsApp',
      icon: FaWhatsapp,
      link: `https://wa.me/?text=${encodedContent}`,
      color: '#25D366',
    },
    {
      name: 'Twitter',
      icon: FiTwitter,
      link: `https://twitter.com/intent/tweet?url=${encodedContent}`,
      color: '#1DA1F2',
    },
    {
      name: 'Telegram',
      icon: FaTelegramPlane,
      link: `https://telegram.me/share/url?url=${encodedContent}`,
      color: '#0088cc',
    },
    {
      name: 'Reddit',
      icon: FaRedditAlien,
      link: `https://www.reddit.com/submit?url=${encodedContent}&title=Awesome%20read`,
      color: '#FF4500',
    },
    {
      name: 'Pinterest',
      icon: FaPinterest,
      link: `https://pinterest.com/pin/create/button/?url=${encodedContent}`,
      color: '#E60023',
    },
    {
      name: 'Facebook',
      icon: FiFacebook,
      link: `https://www.facebook.com/sharer/sharer.php?u=${encodedContent}`,
      color: '#1877F2',
    },
    {
      name: 'E-mail',
      icon: FiMail,
      link: `mailto:?subject=${encodeURIComponent(
        socialMediaSharingArticleTranslation.linkToThePost,
      )}&body=${encodedContent}`,
      color: '#9a9da0',
    },
  ];

  const handleClose = () => {
    copyAttempt.current += 1;
    setCopyFailed(false);
    onClose();
  };

  const handleCopyToClipboard = async (text: string) => {
    const attempt = ++copyAttempt.current;
    setCopyFailed(false);

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (attempt === copyAttempt.current) setCopyFailed(true);
      return;
    }

    if (attempt !== copyAttempt.current) return;

    Gtag.event({
      action: 'copy_to_clipboard',
      category: 'share',
      label: 'share',
      value: text,
    });

    toaster.dismiss();
    toaster.create({
      title: socialMediaSharingArticleTranslation.copied,
      description: socialMediaSharingArticleTranslation.copiedDescription,
      duration: 2000,
      type: 'success',
    });
  };

  const handleShareOnSocialMedia = ({
    socialmedia,
    content,
  }: OnShareSocialMediaProps) => {
    Gtag.event({
      action: 'share_on_social_media',
      category: 'share',
      label: socialmedia
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
      value: content,
    });
  };

  return (
    <>
      <Dialog.Root
        open={isOpen}
        onOpenChange={({ open }) => {
          if (!open) handleClose();
        }}
        placement="center"
        scrollBehavior="inside"
        lazyMount
        unmountOnExit
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content
              aria-modal="true"
              maxW="calc(100% - 2rem)"
              maxH="calc(100dvh - 2rem)"
              w="30rem"
              background="brand.hover"
              color="brand.primary"
              margin="1rem"
            >
              <Dialog.Header flexShrink={0}>
                <Dialog.Title>
                  {socialMediaSharingArticleTranslation.share}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.CloseTrigger asChild>
                <CloseButton
                  aria-label={blogTranslation.close}
                  color="brand.secondary"
                  _hover={{ color: 'brand.primary' }}
                />
              </Dialog.CloseTrigger>
              <Dialog.Body
                display="grid"
                gridTemplateColumns={{
                  base: 'repeat(3, minmax(0, 1fr))',
                  md: 'repeat(4, minmax(0, 1fr))',
                }}
                alignContent="start"
                alignItems="center"
                gap="1rem"
                minH={0}
                overflowY="auto"
              >
                {socialmedias.map((socialmedia) => (
                  <Flex
                    key={socialmedia.name}
                    direction="column"
                    gap="0.5rem"
                    alignItems="center"
                  >
                    <IconButton
                      asChild
                      size="lg"
                      background="brand.command"
                      color="brand.primary"
                      transition="all 0.2s"
                      _hover={{
                        background: 'brand.primary',
                        color: 'brand.hover',
                      }}
                      width="3rem"
                      height="3rem"
                    >
                      <a
                        aria-label={socialmedia.name}
                        href={socialmedia.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          handleShareOnSocialMedia({
                            socialmedia: socialmedia.name,
                            content,
                          })
                        }
                      >
                        <socialmedia.icon
                          color={socialmedia.color}
                          aria-hidden="true"
                        />
                      </a>
                    </IconButton>
                    <Text fontSize="sm">{socialmedia.name}</Text>
                  </Flex>
                ))}
              </Dialog.Body>
              <Dialog.Footer
                flexDirection="column"
                alignItems="stretch"
                flexShrink={0}
              >
                <Flex gap={2}>
                  <Input
                    aria-label={
                      socialMediaSharingArticleTranslation.linkToThePost
                    }
                    readOnly
                    onFocus={(event) => event.currentTarget.select()}
                    background="brand.hover"
                    color="brand.primary"
                    borderColor="brand.primary"
                    value={content}
                    minW={0}
                  />
                  <Button
                    background="brand.background"
                    color="brand.primary"
                    _hover={{
                      background: 'brand.primary',
                      color: 'brand.hover',
                    }}
                    onClick={() => handleCopyToClipboard(content)}
                  >
                    {socialMediaSharingArticleTranslation.copy}
                  </Button>
                </Flex>
                <Text role="status" color="brand.secondary">
                  {copyFailed
                    ? socialMediaSharingArticleTranslation.copyFailed
                    : ''}
                </Text>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
      <Portal>
        <Toaster toaster={toaster}>
          {(toast) => (
            <Toast.Root>
              <Toast.Indicator />
              <Flex flexDirection="column">
                <Toast.Title>{toast.title}</Toast.Title>
                <Toast.Description>{toast.description}</Toast.Description>
              </Flex>
              <Toast.CloseTrigger aria-label={blogTranslation.close} />
            </Toast.Root>
          )}
        </Toaster>
      </Portal>
    </>
  );
};
