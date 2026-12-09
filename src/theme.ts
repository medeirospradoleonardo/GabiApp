export const colors = {
  background: '#FFF7F5',
  surface: '#FFFFFF',
  blush: '#FBE4E8',
  rose: '#E8697D',
  roseDeep: '#C94B67',
  wine: '#8E2A4A',
  gold: '#D9A86C',
  text: '#3A1F2B',
  muted: '#8C6F78',
  line: '#F1D3DA',
  paper: '#FFFBF3',
};

export const gradients = {
  hero: ['#F08A9B', '#C94B67', '#8E2A4A'] as const,
  soft: ['#FFF7F5', '#FBE4E8'] as const,
  photoFade: ['transparent', 'rgba(58,31,43,0.85)'] as const,
};

export const fonts = {
  title: 'PlayfairDisplay_700Bold',
  titleItalic: 'PlayfairDisplay_400Regular_Italic',
  body: 'Nunito_400Regular',
  bodyBold: 'Nunito_700Bold',
  bodyBlack: 'Nunito_800ExtraBold',
};

export const radius = { sm: 10, md: 18, lg: 28 };

export const shadow = {
  shadowColor: '#8E2A4A',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.12,
  shadowRadius: 18,
  elevation: 6,
};
