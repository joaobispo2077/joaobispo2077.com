export const AboutDescriptionStyles = {
  '& strong': {
    color: 'brand.primary',
  },
  '& a': {
    color: 'brand.primary',
    textDecoration: 'underline',
    overflowWrap: 'anywhere',
  },
  '& ul': { listStyleType: 'disc', paddingInlineStart: '1.5rem' },
  '& ol': { listStyleType: 'decimal', paddingInlineStart: '1.5rem' },
  '& p, & ul, & ol': {
    marginBottom: '1.5rem',
    '&:last-child': {
      marginBottom: 0,
    },
  },
};
