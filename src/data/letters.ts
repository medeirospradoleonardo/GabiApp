export type Letter = {
  id: string;
  title: string;
  // Data/hora a partir da qual a carta pode ser aberta. Antes disso ela aparece
  // lacrada, com contagem regressiva. Deixe sem para liberar na hora.
  unlockAt?: string;
  body: string;
  signature?: string;
  // Cartas com draft: true NÃO aparecem no app. Tire quando a carta estiver pronta.
  draft?: boolean;
};

// Cartas aparecem na ordem desta lista (coloque as novas no topo).
export const letters: Letter[] = [
  {
    id: '3-anos',
    title: '3 anos de nós',
    unlockAt: '2026-12-09T17:50:00-03:00',
    body: `Gabi,

Hoje faz três anos que eu te pedi em namoro por um aplicativo, e você disse sim. De lá pra cá, eu fui aprendendo todo dia o tamanho da sorte que eu tive.

Eu queria que você soubesse o quanto eu te amo, e o quanto eu sou feliz de ter alguém como você na minha vida. Você é uma pessoa boa de verdade, daquelas que a gente não encontra duas vezes. É companheira em tudo: nos dias leves, nas viagens, nas risadas, e também nos dias difíceis, quando você fica do meu lado sem eu nem precisar pedir.

Você me apoia, acredita em mim mesmo quando eu duvido, e cuida de mim de um jeito que ninguém nunca cuidou. E o mais bonito é que, sem perceber, você me faz uma pessoa melhor. Eu sou mais paciente, mais tranquilo e mais feliz desde que você chegou. Eu gosto muito de quem eu sou quando estou com você.

É uma honra ter você na minha vida. De verdade. Toda vez que eu olho pra trás e vejo tudo o que a gente já viveu nesses três anos, eu tenho certeza de uma coisa: é com você que eu quero continuar. Quero construir uma casa com você, ter uma família com você, envelhecer do seu lado e continuar escrevendo essa história, capítulo por capítulo.

Obrigado por ser exatamente quem você é. Obrigado pelo seu carinho, pela sua paciência e por todo o amor que você me dá todos os dias.

Feliz três anos, meu amor. Que venham muitos, muitos mais.

Eu te amo.`,
    signature: 'Com todo o meu amor, Leo',
  },
];
