# Your Body · Vendas e estoque

App web da Your Body para o dia a dia de vendas na Grande Florianópolis. Menu: Início (painel), Rota, Pedidos, Entregas, Clientes, Estoque, A receber, Produtos, Automax e Conta.

- **Rota:** monta a rota de visitas do dia a partir do mapeamento (17/12/2026, com as lojas da Rede Cia da Saúde).
- **Pedidos:** venda ou consignado, com situação (orçamento, confirmado, entregue, cancelado), pagamento, prazo e entrega.
- **Consignado:** no acerto, o que o cliente vendeu vira valor a receber e o que voltou entra de novo no estoque.
- **Estoque:** em estoque, reservado, disponível e em consignação; entrada manual, entrada pelo XML da NF-e e contagem.
- **A receber:** vencidos, a vencer, pagamentos e lembrete no WhatsApp.
- **Automax:** notas fiscais, compras e financeiro ficam no Automax. A tela mostra o que falta lançar lá, copia os dados e baixa planilhas. Nada é enviado sozinho.

Nenhum dado de cliente, pedido ou estoque fica neste repositório: sem login, fica no aparelho (localStorage); com login, no Supabase, protegido por usuário.

## Dados online (qualquer aparelho)

1. No Supabase, rode `supabase_rota_clientes.sql` (clientes) e `supabase_sistema.sql` (produtos, pedidos e estoque) no SQL Editor. As duas tabelas ficam no esquema `rota`, que precisa estar em Project Settings > Data API > Exposed schemas. Não exponha o esquema `public`.
2. Em Authentication > Users, crie o seu usuário (e-mail e senha).
3. Em `config.js`, cole a Project URL e a chave pública (publishable ou anon). Nunca a chave secreta.

Depois é só entrar em Conta com e-mail e senha. Cada usuário só vê os próprios dados.
