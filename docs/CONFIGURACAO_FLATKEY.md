# Configuração local do Supabase e Flatkey

Crie um arquivo `.env.local` na raiz do projeto durante o desenvolvimento. O aplicativo Electron também aceita `.env`. Esses arquivos são ignorados pelo Git.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
FLATKEY_API_KEY=YOUR_NEW_FLATKEY_API_KEY
FLATKEY_MODEL=gemini-3-flash-preview
```

Use os valores públicos do seu projeto Supabase e uma chave Flatkey nova. Não configure nem use `SUPABASE_SERVICE_ROLE_KEY` neste aplicativo.

## Flatkey

O Estúdio IA chama `https://router.flatkey.ai/v1/chat/completions` pelo backend local, com autenticação Bearer. `FLATKEY_API_KEY` e `FLATKEY_MODEL` não usam o prefixo `NEXT_PUBLIC_`; a chave nunca é enviada ao navegador nem devolvida pela API do aplicativo.

O modelo padrão é `gemini-3-flash-preview`. Se a Flatkey não reconhecer esse identificador ou não tiver acesso habilitado para a chave, confira o catálogo e os registros de uso da Flatkey e ajuste `FLATKEY_MODEL`.

## Controles de uso

- Antes de chamar o modelo, regras locais classificam a solicitação como geração de ideias, roteiro ou recomendação de ferramentas.
- Só até três trechos da transcrição são escolhidos por relevância; cada trecho tem limite de tamanho.
- No máximo quatro mensagens recentes e 1.200 caracteres por mensagem são incluídos no histórico.
- Cada registro de projeto, canal ou personagem enviado como contexto é limitado a 1.500 caracteres.
- Cada tipo de solicitação tem um limite de saída próprio (650 a 1.800 tokens).
- Uma solicitação idêntica à última pergunta da conversa é bloqueada antes da chamada.
- Solicitações vazias, sem chave, sem sessão ou com dados/contexto inválidos não geram chamadas Flatkey.

Esses limites reduzem o contexto enviado, mas não prometem custo zero; cada geração aceita ainda pode consumir créditos conforme o preço vigente do modelo na Flatkey.

## Electron instalado

Antes de executar `npm run desktop:build`, configure as variáveis públicas do Supabase no arquivo local para que o Next.js as inclua no aplicativo. A chave Flatkey não é empacotada. Na versão instalada, o processo local do Electron lê `.env.local` ou `.env` da pasta de dados do aplicativo (`app.getPath("userData")`); coloque ali as variáveis `FLATKEY_API_KEY` e `FLATKEY_MODEL`.

Nunca compartilhe esses arquivos ou cole as chaves em chats, repositórios ou capturas de tela. Se uma chave privada já foi exposta, revogue-a e gere outra no respectivo painel.
