# FERANIX DARK VIDEOS

Estúdio pessoal para organizar projetos e materiais de produção audiovisual. A interface web usa Next.js e Supabase; o aplicativo Electron continua sendo executado localmente.

## Executar localmente

```bash
npm ci
npm run dev
```

Para iniciar a versão Electron durante o desenvolvimento:

```bash
npm run desktop:dev
```

### Configurar o Supabase no Electron

Em desenvolvimento, crie `.env.local` na raiz do projeto com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`; não use `.env.example`, pois ele não é carregado pelo Next.js.

Na versão Electron empacotada, o aplicativo lê `.env.local` ou `.env` do diretório de dados do usuário do Electron (`app.getPath("userData")`). Reinicie o aplicativo depois de alterar essas configurações. O cliente recebe a URL e a chave publicável do servidor local em tempo de execução; não coloque chaves privilegiadas nesse arquivo.

O Electron mantém sua própria sessão autenticada, separada do navegador. Entre uma vez na janela do aplicativo; a sessão é persistida localmente entre reinicializações.

## Publicar a versão web na Vercel

Importe este repositório na Vercel. O framework Next.js e o comando de build (`npm run build`) são detectados pelo projeto.

Configure as variáveis em **Project Settings → Environment Variables**:

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave publicável/anon do Supabase |
| `FLATKEY_API_KEY` | Chave secreta da Flatkey, necessária para os recursos de IA |
| `FLATKEY_MODEL` | Opcional: modelo Flatkey; o aplicativo usa um padrão se omitido |

Não configure uma chave `service_role` no frontend ou em variáveis `NEXT_PUBLIC_*`. Mantenha chaves secretas somente nas configurações de ambiente da Vercel, nunca no repositório.

Depois do primeiro deploy, configure a URL do domínio da Vercel nas URLs do site e de redirecionamento da autenticação Supabase. O deploy na Vercel hospeda a versão web; ele não gera nem hospeda o aplicativo Electron.

Os arquivos SQL em [`supabase/`](./supabase/) documentam o esquema do projeto. Verifique a estrutura existente antes de aplicar qualquer script no banco.
