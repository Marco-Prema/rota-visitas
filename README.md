# Rota de visitas

App web para montar a rota de visitas do dia na Grande Florianópolis (Your Body).
Dados: mapeamento de 17/12/2026 (com as lojas da Rede Cia da Saúde).

## Clientes e lembrete de estoque

O botão **Cliente** em cada parada abre o cadastro da pessoa ou empresa. A seção Clientes mostra quem está no dia da mensagem de estoque (a cada 15 dias, ajustável) e abre o WhatsApp com o texto pronto para você enviar. Sem login, os clientes ficam salvos só no aparelho (localStorage), nunca neste repositório. Use "Backup" para copiar ou restaurar a lista.

## Lista online (qualquer aparelho)

1. No Supabase, rode `supabase_rota_clientes.sql` no SQL Editor e, em Project Settings > Data API, adicione o esquema `rota` em Exposed schemas.
2. Em Authentication > Users, crie o seu usuário (e-mail e senha).
3. Edite `config.js` e cole a Project URL e a chave pública (publishable ou anon). Nunca a chave secreta.

Depois é só entrar com e-mail e senha na seção Clientes. Cada usuário só vê os próprios clientes.
