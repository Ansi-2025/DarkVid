# Módulos pessoais de produção

O FERANIX é um estúdio pessoal. A navegação não inclui clientes nem controle de créditos. O Estúdio IA gera rascunhos de ideias, roteiros e prompts usando Flatkey; a revisão e o salvamento dos resultados continuam sob controle do usuário.

## Preparação do Supabase

1. Mantenha as credenciais públicas no `.env.local`.
2. No SQL Editor do Supabase, execute `supabase/personal-production.sql` depois da fundação já aplicada.
3. Reinicie o servidor local de desenvolvimento.
4. Configure `FLATKEY_API_KEY` e `FLATKEY_MODEL` localmente para habilitar o Estúdio IA. Veja `docs/CONFIGURACAO_FLATKEY.md`.

O SQL adicional cria as tabelas `tools`, `knowledge_documents`, `prompts` e `publications`, habilita RLS e mantém os arquivos no bucket privado `feranix-assets`. Não apaga nem altera dados existentes.

O SQL de fundação versionado no projeto foi ajustado para novas instalações sem tabelas ou campos de clientes. Se a fundação antiga já foi executada, suas tabelas e dados legados permanecem no Supabase, mas a interface não os utiliza.

## Módulos operacionais

- **Personagens:** criar, listar, editar e excluir; salvar snapshots de versões da identidade; enviar referências visuais.
- **Canais:** CRUD de canais e linhas editoriais.
- **Projetos:** CRUD, associação a canal/personagem e atualização da etapa.
- **Roteiros:** escrever, editar, marcar como aprovado e confirmar antes de alterar texto aprovado.
- **Storyboard:** organizar cenas manualmente com narração, descrição visual, prompts e ordem.
- **Ferramentas:** manter catálogo pessoal e suas fontes.
- **Biblioteca de prompts:** CRUD, copiar, duplicar e marcar favoritos.
- **Publicações:** registrar métricas e links.
- **Conhecimento e arquivos:** upload para Storage privado, listagem, acesso por URL assinada e exclusão.

O upload de documentos grava o arquivo e seus metadados. O Estúdio IA consulta a transcrição versionada das referências FERANIX; arquivos enviados à Biblioteca ainda não são extraídos nem incluídos nas conversas.

O tamanho máximo é limitado pelo bucket do Supabase configurado pela fundação (50 MB por arquivo). O Storage e banco exigem uma conexão válida e usuário autenticado. RLS filtra os registros pela conta autenticada.
