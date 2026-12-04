# Comissão de divulgação por link — Lopes Responde Pro

## Regra aprovada pelo proprietário
- Cada divulgador terá um link exclusivo de indicação.
- Quando uma pessoa contratar um plano pago por esse link, o sistema atribuirá a contratação ao divulgador.
- A comissão será de **10% do valor efetivamente pago na primeira cobrança confirmada** daquela contratação.
- Exemplo: uma contratação Master de R$ 100,00 gera R$ 10,00 de comissão ao divulgador, após confirmação do pagamento.
- A comissão deve ser registrada automaticamente após confirmação autenticada do pagamento pelo provedor, nunca apenas porque alguém clicou no link, preencheu cadastro ou iniciou checkout.
- Cancelamentos, estornos e chargebacks devem ajustar ou reverter a comissão correspondente, com histórico auditável.
- Cada venda só pode gerar uma comissão; webhooks repetidos não podem duplicar o lançamento.
- O painel deve mostrar link, cliente indicado (com dados protegidos), plano, valor pago, percentual, comissão, estado e data.

## Separação das regras
Esta comissão de 10% sobre a cobrança atribuída ao link é diferente da participação de 10% do lucro líquido destinada ao Administrador Ajudante. São regras e livros-razão separados. A comissão de indicação não deve ser descontada nem confundida com a participação do Ajudante sem uma regra contábil expressa.

## Repasse
O cálculo e o registro podem ser automáticos após a confirmação do pagamento. A transferência efetiva ao divulgador só poderá ser automática depois da integração e validação de um provedor de pagamentos que permita repasses a beneficiários, com identificação, consentimento, segurança e auditoria adequados.

## Ponto ainda a confirmar
A regra acima define a comissão da primeira cobrança confirmada. Comissão sobre renovações mensais ou futuras compras do mesmo cliente precisa de confirmação expressa do proprietário antes de ser ativada.

## Estado atual
Este documento registra o requisito aprovado. Não significa que links rastreáveis, checkout, webhooks, cálculo automático ou transferências estejam implementados ou ativos em produção.
