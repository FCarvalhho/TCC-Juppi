import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';
import { DARK_COLORS, LIGHT_COLORS } from '@/src/theme/palette';

// Arquivo especial do Expo Router, executado apenas na renderização web.
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
body {
  background-color: ${LIGHT_COLORS.background};
}
@media (prefers-color-scheme: dark) {
  body {
    background-color: ${DARK_COLORS.background};
  }
}`;
