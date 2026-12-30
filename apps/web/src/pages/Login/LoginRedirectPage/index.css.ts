import { typography, vars } from '@azit/design-system';
import { composeStyles, style } from '@vanilla-extract/css';

import { container } from '@/shared/styles/container.css';

export const loginContainer = composeStyles(
  container,
  style({
    flex: 1,
    position: 'relative',
    minHeight: '100%',
  })
);

export const logoWrapper = style({
  position: 'fixed',
  top: 240,
  left: 0,
  right: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-start',
});

export const logoImage = style({
  width: 182,
  height: 67,
  objectFit: 'contain',
});

export const statusText = style([
  typography.body.b2_medium,
  {
    marginTop: 8,
    color: vars.colors.white,
  },
]);
