# Amor 💗

O app em que o Leo pediu a Gabi em namoro, agora repaginado.

**Abas:** Nós (contador e próximas datas) · História (os lugares) · Conversa (a primeira conversa) · Momentos (galeria) · Cartas.

## Editar o conteúdo

Tudo que muda com frequência fica em `src/data/`:

| Arquivo | O que tem |
| --- | --- |
| `config.ts` | Data e hora do pedido de namoro, nomes |
| `letters.ts` | Cartas. `unlockAt` deixa a carta lacrada até a data; `draft: true` esconde a carta |
| `specialDates.ts` | Datas anuais (aniversários etc.) e marcos em dias |
| `story.ts` | Os lugares da linha do tempo |
| `firstChat.ts` | A primeira conversa |

## Galeria no Google Drive

A aba **Momentos** usa a pasta **"Amor — Galeria"** no Google Drive. Cada álbum é uma subpasta dela. Criar, renomear ou excluir álbuns e fotos no app faz o mesmo no Drive. Excluir manda para a lixeira do Drive, que guarda por 30 dias.

- Quem cria a pasta é o primeiro a entrar (botão "Criar a pasta no meu Drive").
- Para a outra pessoa ver a galeria: na aba Momentos, toque na foto de perfil → **Compartilhar a galeria** → e-mail dela. Depois ela entra com a conta dela e toca em "Procurar de novo".
- O app só mexe na pasta "Amor — Galeria". O app acha essa pasta por uma marca interna, não pelo nome; renomear a pasta no Drive não quebra nada.

### Configuração do Google Cloud (uma vez só)

Em https://console.cloud.google.com, com a sua conta:

1. **Criar projeto:** clique no seletor de projeto no topo → Novo projeto → nome "Amor".
2. **Ativar a API:** APIs e serviços → Biblioteca → procure **Google Drive API** → Ativar.
3. **Tela de consentimento** (APIs e serviços → Tela de consentimento OAuth / "Google Auth Platform"):
   - Tipo de usuário: **Externo**. Nome do app: Amor. E-mail de suporte: o seu.
   - Em **Acesso a dados / Escopos**, adicione `https://www.googleapis.com/auth/drive`.
   - Em **Público-alvo**, clique em **Publicar app** (colocar "Em produção"). Não precisa mandar para verificação. Sem publicar, o Google desloga vocês a cada 7 dias.
4. **Credencial Android** (Clientes → Criar cliente → tipo **Android**):
   - Nome do pacote: `com.leogabi.amor`
   - Impressão digital SHA-1: `21:CB:81:93:F8:B0:68:46:73:DE:D5:91:F5:A2:4B:92:12:1D:70:92`
5. **Credencial Web** (Criar cliente → tipo **Aplicativo da Web**, nome "Amor web", sem URLs). Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e cole em `GOOGLE_WEB_CLIENT_ID`, em `src/data/config.ts`. Depois publique com `eas update`.

Ao entrar pela primeira vez, o Google mostra **"O Google não verificou este app"**. Isso é esperado num app pessoal: toque em **Avançado → Acessar Amor (não seguro)** e permita o acesso ao Drive.

## Rodar no computador

```bash
npm install
npx expo start
```

Abra com o app **Expo Go** no celular (lendo o QR code).

## Atualização automática

O app usa **EAS Update**: mudanças de código, texto e fotos chegam pelo ar. Ao abrir o app (ou voltar pra ele), ele baixa a versão nova e mostra o aviso "Tem novidade aqui pra você 💌". Se ninguém tocar no aviso, a versão nova entra na próxima abertura.

### Configuração (uma vez só)

1. Crie uma conta grátis em https://expo.dev.
2. No terminal, na pasta do projeto:
   ```bash
   npm install -g eas-cli
   eas login
   eas init                # liga o projeto à sua conta (grava o projectId no app.json)
   eas update:configure    # grava a URL de atualização no app.json
   ```
3. Gere o APK: `eas build -p android --profile production`. No fim sai um link; abra no celular de cada um, baixe e instale. Desinstale o app antigo antes (ele tem outra assinatura).
4. Faça commit das mudanças que o `eas init` fez no `app.json`.

### Publicar uma atualização

- **Na mão:** `eas update --channel production --environment production --message "o que mudou"`
- **Automático pelo GitHub:** crie um token em expo.dev → Account settings → Access tokens e salve como secret `EXPO_TOKEN` no repositório (Settings → Secrets and variables → Actions). Daí todo push na `main` publica sozinho (`.github/workflows/update.yml`).

### Quando precisa de APK novo (versão nativa)

Precisa de APK novo quando muda algo nativo: uma biblioteca com código nativo, ícone ou splash, ou permissões. Para isso, rode:

```bash
npm run release -- 2.3.0 "O que mudou nesta versão"
```

O script aumenta a versão no `app.json`, gera o APK na Expo, espera o build terminar e cria o release `v2.3.0` no GitHub com o APK anexado. Ao abrir o app, os celulares mostram **"Nova versão do app"**. Com um toque em **Atualizar agora**, o app baixa o APK e abre o instalador do Android. Depois faça commit do `app.json`.

- O Android sempre pede um toque em "Instalar". Isso é regra do sistema para apps fora da Play Store.
- Atualizações pelo ar (`npm run update`) só chegam em quem estiver na mesma `version`. Publique depois do release, quando os celulares já tiverem atualizado.
- O repositório é **público**: os APKs dos releases (e o código, com a conversa e as fotos dos lugares) podem ser baixados por qualquer pessoa.
