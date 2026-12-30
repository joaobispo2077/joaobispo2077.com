import type { Link } from './links';

import { IconButton, Menu, Portal } from '@chakra-ui/react';
import { FiMenu, FiX } from 'react-icons/fi';

import { useTranslation } from '@src/hooks/useTranslation';

import { NavMobileItem } from './NavMobileItem';

type NavbarMobileProps = {
  links: Link[];
};

export function NavbarMobile({ links }: NavbarMobileProps) {
  const { navbarTranslation } = useTranslation();

  return (
    <Menu.Root
      positioning={{ placement: 'bottom-end' }}
      lazyMount
      unmountOnExit
    >
      <Menu.Trigger asChild>
        <IconButton
          aria-label={navbarTranslation.openNavigation}
          color="#52606C"
          background="#EDF2F7"
          _hover={{ background: 'brand.hover', color: 'brand.primary' }}
          _open={{ background: '#CBD5E0' }}
        >
          <Menu.Context>
            {({ open }) => (open ? <FiX /> : <FiMenu />)}
          </Menu.Context>
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content
            bg="brand.background"
            border="1px solid #56616E"
            width="14rem"
          >
            {links.map((link) => (
              <NavMobileItem href={link.url} key={link.name}>
                {link.text}
              </NavMobileItem>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
