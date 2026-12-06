# Integração Amazon — Fase 1

## Objetivo
Importar pedidos da Amazon para o usuário autenticado, começando no Sandbox, sem alterar pedidos ou valores preenchidos manualmente.

## Entregas
- Página **Integração Amazon** na navegação, mostrando ambiente, última sincronização e o aviso de respostas estáticas do Sandbox.
- Botões **Testar conexão** e **Sincronizar pedidos**, com resultados e erros legíveis.
- Conexão segura por funções no backend, com token LWA em cache, retry/backoff para limite de requisições e nenhuma credencial no frontend.
- Importação paginada da Orders API v2026-01-01, incluindo comprador, endereço, valores, prazos, pacotes e cancelamento.
- Novos campos nos pedidos: item Amazon, ASIN, SKU, prazos, status de atendimento, origem e indicação de taxa real.
- Custo automático pelo ASIN apenas na criação; ressincronizações não sobrescrevem custo, ID Shopee, conta, rastreio ou pagamento manual.
- Identificação visual de pedidos Amazon e alertas para envio em menos de 24 horas ou atrasado.
- Correção do Financeiro para excluir cancelados, devolvidos e reembolsados do faturamento e usar a regra de lucro compartilhada.
- Testes das regras financeiras e dos alertas de prazo.

## Credenciais
Solicitar pelo formulário seguro: ID e segredo do cliente LWA, refresh token, ID do vendedor e ambiente `sandbox`.

## Verificação
- Conferir compilação e testes automatizados.
- Testar as funções com a sessão autenticada quando as credenciais estiverem cadastradas.
- Validar no app a conexão, a sincronização e a preservação dos dados manuais.

## Depois desta fase
Parar para o teste no Sandbox. Finanças, catálogo e ações de escrita na Amazon ficam para as fases seguintes.
