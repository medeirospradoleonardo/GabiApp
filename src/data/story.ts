import type { ImageProps } from 'expo-image';

export type StoryStep = {
  chapter: string;
  place: string;
  emoji: string;
  text: string;
  image?: ImageProps['source'];
};

// Os lugares da nossa história, em ordem.
export const story: StoryStep[] = [
  {
    chapter: '1º encontro',
    place: 'Autoescola',
    emoji: '🙋‍♀️🙋‍♂️',
    text: 'O lugar em que a gente se viu pessoalmente pela primeira vez.',
    image: require('../../assets/images/autoEscola.jpg'),
  },
  {
    chapter: '1º encontro',
    place: 'DBB',
    emoji: '👫',
    text: 'Onde tivemos nossa primeira conversa cara a cara.',
    image: require('../../assets/images/dbb.jpg'),
  },
  {
    chapter: '1º encontro',
    place: 'Praça',
    emoji: '💋',
    text: 'O lugar do nosso primeiro beijo.',
    image: require('../../assets/images/praca.png'),
  },
  {
    chapter: '2º encontro',
    place: 'Jeronimo',
    emoji: '🤦‍♂️',
    text: 'Onde a gente teve uma conversa séria.',
    image: require('../../assets/images/jeronimo.jpg'),
  },
  {
    chapter: '3º encontro',
    place: 'Apartamento',
    emoji: '💍',
    text: 'Onde eu te pedi em namoro — por esse app. E você disse sim. ❤️',
    image: require('../../assets/images/apartamento.png'),
  },
];
