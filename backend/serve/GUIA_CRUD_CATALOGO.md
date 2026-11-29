# Catálogo do MVP

O proprietário mantém suas arenas e espaços por /api/v1/gestao. O catálogo público inclui somente recursos ativos, publicados e com titular aprovado/ativo.

A arena contém nome, descrição, endereço, bairro/cidade/estado, coordenadas, fuso e contato. Nome, endereço, localização ou fuso exigem nova aprovação. Compromissos impedem alteração de fuso.

O espaço contém nome, descrição, modalidades múltiplas, piso, cobertura, iluminação e uma unidade de cobrança:

- POR_HORA: precoHora positivo; reserva por horas inteiras.
- POR_SESSAO: precoSessao positivo e duracaoSessaoMinutos positiva; uma sessão por reserva.

Não misture os dois preços no cadastro. Ajustes valem somente para contratos novos. Não há tarifa de pico, desconto por duração, capacidade/vendas individuais, jogadores ou pilotos.

Pausa e exclusão lógica exigem resolver compromissos e pendências. Exclusão não apaga reservas, pagamentos ou avaliações. Reativação não contorna aprovação administrativa. Modalidade usada em compromisso não pode ser removida.

Geocodificação autenticada em GET /api/v1/localizacao/geocodificar?endereco=... retorna candidatos. Sem chave Geoapify, responde 503. Busca pública por coordenadas, bairro, modalidade, preço e intervalo continua independente da chave.

Consulte ../../MVP_CONTRATOS.md para DTOs, unidades, filtros e disponibilidade.

