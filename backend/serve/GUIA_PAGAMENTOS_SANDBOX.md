# Pagamentos do MVP — Asaas Sandbox

O ambiente é exclusivamente Sandbox. Uma pessoa paga o total por Pix ou cartão. O checkout externo coleta os dados de pagamento; o Juppi não armazena dados de cartão.

Configure JUPPI_PAGAMENTOS_HABILITADO, JUPPI_ASAAS_API_KEY, JUPPI_ASAAS_WEBHOOK_TOKEN e JUPPI_PAGAMENTOS_URL_RETORNO no .env local. Reinicie a API. A URL do webhook deve ser HTTPS pública, incluindo /api/v1/webhooks/asaas. A fila do provedor precisa estar ativa. O token não substitui a chave da API.

O webhook autenticado apenas persiste o evento. O backend consulta o provedor, valida valor/meio/referência e decide a confirmação. Retenção vencida não é reaberta; pagamento tardio gera devolução integral. Eventos e cobranças repetidos não duplicam confirmação.

Antes de pagar, use POST /api/v1/reservas/online/previa e mostre o aviso. Criação exige Idempotency-Key. O preço é calculado no servidor. A confirmação sem cobrança exige benefício de 100%; não há reserva online gratuita sem esse benefício.

Cancelamento do atleta: mais de seis horas devolve integralmente; seis horas ou menos, antes do início, devolve 50%; início/falta não gera reembolso. Não há janela gratuita após pagar. Antes de cancelar, consulte a prévia. R$ 30,01 geram R$ 15,01 de devolução na regra de metade.

O valor bruto é preservado. A devolução solicitada e a efetivamente conciliada são campos distintos; apenas estornos DONE contam como devolvidos. Resultado indeterminado não autoriza reenviar um estorno cegamente. A obrigação persiste para conciliação, mesmo quando o provedor está indisponível.

Cancelamento da arena libera o intervalo e oferece reembolso integral ou remarcação em sete dias; a escolha de remarcação inclui o novo horário. O crédito reaproveita o recebimento original, sem nova cobrança. Benefícios compensatórios são separados da remarcação.

Os testes automatizados usam gateway simulado e servidor HTTP local para o contrato do adaptador. Isso não equivale a pagamento ou estorno executado no serviço externo desta cópia.

Referências: https://docs.asaas.com/reference/estornar-cobranca e https://docs.asaas.com/docs/estornos. Contratos completos em ../../MVP_CONTRATOS.md.

