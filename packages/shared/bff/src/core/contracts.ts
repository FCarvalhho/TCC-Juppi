// Gerado a partir do OpenAPI do backend; cópia local, sem dependência entre aplicações.
export type Schema = { $ref?: string; type?: string; format?: string; properties?: Record<string, Schema>; required?: string[]; items?: Schema; enum?: string[]; minLength?: number; maxLength?: number; minimum?: number; maximum?: number; minItems?: number; maxItems?: number; pattern?: string; default?: unknown };
export type Route = {path: string; method: string; id: string; public: boolean; parameters: {name: string; in: string; required?: boolean; schema: Schema}[]; body?: Schema; multipart: boolean; deprecated: boolean};
export const schemas: Record<string, Schema> = {
  "AtualizarProprietarioRequest": {
    "type": "object",
    "properties": {
      "razaoSocial": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "nomeFantasia": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "telefone": {
        "type": "string",
        "maxLength": 20,
        "minLength": 0
      },
      "versao": {
        "type": "integer",
        "format": "int64",
        "minimum": 0
      }
    },
    "required": [
      "razaoSocial",
      "versao"
    ]
  },
  "ProprietarioDetalhadoResponse": {
    "type": "object",
    "properties": {
      "usuarioId": {
        "type": "string",
        "format": "uuid"
      },
      "razaoSocial": {
        "type": "string"
      },
      "nomeFantasia": {
        "type": "string"
      },
      "tipoDocumento": {
        "type": "string",
        "enum": [
          "CPF",
          "CNPJ"
        ]
      },
      "numeroDocumento": {
        "type": "string"
      },
      "telefone": {
        "type": "string"
      },
      "situacao": {
        "type": "string",
        "enum": [
          "PENDENTE",
          "APROVADA",
          "REJEITADA"
        ]
      },
      "motivoValidacao": {
        "type": "string"
      },
      "versao": {
        "type": "integer",
        "format": "int64"
      },
      "criadoEm": {
        "type": "string",
        "format": "date-time"
      },
      "atualizadoEm": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "AtualizarAtletaRequest": {
    "type": "object",
    "properties": {
      "nomeCompleto": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "versao": {
        "type": "integer",
        "format": "int64",
        "minimum": 0
      }
    },
    "required": [
      "nomeCompleto",
      "versao"
    ]
  },
  "AtletaDetalhadoResponse": {
    "type": "object",
    "properties": {
      "usuarioId": {
        "type": "string",
        "format": "uuid"
      },
      "nomeCompleto": {
        "type": "string"
      },
      "cpf": {
        "type": "string"
      },
      "dataNascimento": {
        "type": "string",
        "format": "date"
      },
      "versao": {
        "type": "integer",
        "format": "int64"
      },
      "criadoEm": {
        "type": "string",
        "format": "date-time"
      },
      "atualizadoEm": {
        "type": "string",
        "format": "date-time"
      },
      "fotoUrl": {
        "type": "string"
      },
      "esporteIds": {
        "type": "array",
        "items": {
          "type": "integer",
          "format": "int32"
        }
      }
    }
  },
  "AtualizarInteressesRequest": {
    "type": "object",
    "properties": {
      "esporteIds": {
        "type": "array",
        "items": {
          "type": "integer",
          "format": "int32",
          "minimum": 0
        },
        "maxItems": 30,
        "minItems": 0
      },
      "versao": {
        "type": "integer",
        "format": "int64",
        "minimum": 0
      }
    },
    "required": [
      "esporteIds",
      "versao"
    ]
  },
  "FotoPrincipalResponse": {
    "type": "object",
    "properties": {
      "fotoUrl": {
        "type": "string"
      },
      "fotoGestaoUrl": {
        "type": "string"
      },
      "versaoFoto": {
        "type": "integer",
        "format": "int64"
      }
    }
  },
  "QuadraRequest": {
    "type": "object",
    "properties": {
      "nome": {
        "type": "string",
        "maxLength": 50,
        "minLength": 0
      },
      "descricao": {
        "type": "string",
        "maxLength": 2000,
        "minLength": 0
      },
      "tipoPiso": {
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      "coberta": {
        "type": "boolean"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      },
      "precoHora": {
        "type": "number",
        "maximum": 99999999.99,
        "minimum": 0.01
      },
      "esporteIds": {
        "type": "array",
        "items": {
          "type": "integer",
          "format": "int32",
          "minimum": 0
        },
        "maxItems": 30,
        "minItems": 1
      },
      "iluminada": {
        "type": "boolean"
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoSessao": {
        "type": "number",
        "maximum": 99999999.99,
        "minimum": 0.01
      },
      "duracaoSessaoMinutos": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      }
    },
    "required": [
      "nome"
    ]
  },
  "EsporteResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int32"
      },
      "nome": {
        "type": "string"
      }
    }
  },
  "QuadraGerenciadaResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "nome": {
        "type": "string"
      },
      "descricao": {
        "type": "string"
      },
      "tipoPiso": {
        "type": "string"
      },
      "coberta": {
        "type": "boolean"
      },
      "precoHora": {
        "type": "number"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32"
      },
      "esporte": {
        "type": "string"
      },
      "ativa": {
        "type": "boolean"
      },
      "modalidades": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/EsporteResponse"
        }
      },
      "iluminada": {
        "type": "boolean"
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoUnitario": {
        "type": "number"
      },
      "duracaoSessaoMinutos": {
        "type": "integer",
        "format": "int32"
      },
      "fotoUrl": {
        "type": "string"
      }
    }
  },
  "HorarioRequest": {
    "type": "object",
    "properties": {
      "diaDaSemana": {
        "type": "integer",
        "format": "int32",
        "maximum": 6,
        "minimum": 0
      },
      "horaInicio": {
        "type": "string"
      },
      "horaFim": {
        "type": "string"
      }
    },
    "required": [
      "diaDaSemana",
      "horaFim",
      "horaInicio"
    ]
  },
  "HorarioResponse": {
    "type": "object",
    "properties": {
      "diaDaSemana": {
        "type": "integer",
        "format": "int32"
      },
      "horaInicio": {
        "type": "string"
      },
      "horaFim": {
        "type": "string"
      }
    }
  },
  "ArenaRequest": {
    "type": "object",
    "properties": {
      "nome": {
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      "descricao": {
        "type": "string",
        "maxLength": 2000,
        "minLength": 0
      },
      "endereco": {
        "type": "string",
        "maxLength": 500,
        "minLength": 0
      },
      "bairro": {
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      "cidade": {
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      "estado": {
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Za-z]{2}"
      },
      "latitude": {
        "type": "number",
        "maximum": 90,
        "minimum": -90
      },
      "longitude": {
        "type": "number",
        "maximum": 180,
        "minimum": -180
      },
      "fusoHorario": {
        "type": "string",
        "maxLength": 60,
        "minLength": 0
      },
      "telefoneContato": {
        "type": "string",
        "maxLength": 20,
        "minLength": 0
      }
    },
    "required": [
      "cidade",
      "endereco",
      "estado",
      "latitude",
      "longitude",
      "nome"
    ]
  },
  "ArenaResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "nome": {
        "type": "string"
      },
      "descricao": {
        "type": "string"
      },
      "endereco": {
        "type": "string"
      },
      "bairro": {
        "type": "string"
      },
      "cidade": {
        "type": "string"
      },
      "estado": {
        "type": "string"
      },
      "latitude": {
        "type": "number"
      },
      "longitude": {
        "type": "number"
      },
      "fusoHorario": {
        "type": "string"
      },
      "telefoneContato": {
        "type": "string"
      },
      "situacao": {
        "type": "string",
        "enum": [
          "RASCUNHO",
          "EM_ANALISE",
          "PUBLICADA",
          "REJEITADA",
          "SUSPENSA"
        ]
      },
      "proprietarioId": {
        "type": "string",
        "format": "uuid"
      },
      "ativa": {
        "type": "boolean"
      },
      "fotoUrl": {
        "type": "string"
      }
    }
  },
  "ConfiguracaoReservasRequest": {
    "type": "object",
    "properties": {
      "antecedenciaMinutos": {
        "type": "integer",
        "format": "int32",
        "minimum": 15
      }
    },
    "required": [
      "antecedenciaMinutos"
    ]
  },
  "ConfiguracaoReservasResponse": {
    "type": "object",
    "properties": {
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "antecedenciaMinutos": {
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "AsaasWebhookRequest": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "maxLength": 200,
        "minLength": 0
      },
      "event": {
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      "checkout": {
        "$ref": "#/components/schemas/Checkout"
      },
      "payment": {
        "$ref": "#/components/schemas/Payment"
      }
    },
    "required": [
      "event",
      "id"
    ]
  },
  "Checkout": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Za-z0-9_-]{1,150}"
      },
      "externalReference": {
        "type": "string",
        "maxLength": 200,
        "minLength": 0
      }
    },
    "required": [
      "id"
    ]
  },
  "Payment": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Za-z0-9_-]{1,150}"
      }
    },
    "required": [
      "id"
    ]
  },
  "AdicionarProprietarioRequest": {
    "type": "object",
    "properties": {
      "razaoSocial": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "tipoDocumento": {
        "type": "string",
        "enum": [
          "CPF",
          "CNPJ"
        ]
      },
      "numeroDocumento": {
        "type": "string",
        "maxLength": 14,
        "minLength": 0
      },
      "telefone": {
        "type": "string",
        "maxLength": 20,
        "minLength": 0
      }
    },
    "required": [
      "numeroDocumento",
      "razaoSocial",
      "tipoDocumento"
    ]
  },
  "CadastroResponse": {
    "type": "object",
    "properties": {
      "usuarioId": {
        "type": "string",
        "format": "uuid"
      },
      "papeis": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "ATLETA",
            "PROPRIETARIO",
            "ADMINISTRADOR"
          ]
        }
      }
    }
  },
  "AdicionarAtletaRequest": {
    "type": "object",
    "properties": {
      "nomeCompleto": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "cpf": {
        "type": "string",
        "minLength": 1,
        "pattern": "[0-9]{11}"
      },
      "dataNascimento": {
        "type": "string",
        "format": "date"
      }
    },
    "required": [
      "cpf",
      "dataNascimento",
      "nomeCompleto"
    ]
  },
  "CondicoesContratadasResponse": {
    "type": "object",
    "properties": {
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoUnitario": {
        "type": "number"
      },
      "duracaoMinutos": {
        "type": "integer",
        "format": "int32"
      },
      "precoIntegral": {
        "type": "number"
      }
    }
  },
  "ReservaResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "quadraId": {
        "type": "string",
        "format": "uuid"
      },
      "atletaId": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "nomeArena": {
        "type": "string"
      },
      "nomeQuadra": {
        "type": "string"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32"
      },
      "inicio": {
        "type": "string",
        "format": "date-time"
      },
      "fim": {
        "type": "string",
        "format": "date-time"
      },
      "status": {
        "type": "string",
        "enum": [
          "PAGAMENTO_PENDENTE",
          "CONFIRMADA",
          "CONCLUIDA",
          "EXPIRADA",
          "CANCELADA_PELO_ATLETA",
          "CANCELADA_PELO_PROPRIETARIO",
          "AUSENCIA",
          "SOLICITADA",
          "REJEITADA"
        ]
      },
      "modalidadeReserva": {
        "type": "string",
        "enum": [
          "ONLINE",
          "PRESENCIAL"
        ]
      },
      "precoTotal": {
        "type": "number"
      },
      "criadoEm": {
        "type": "string",
        "format": "date-time"
      },
      "confirmadaEm": {
        "type": "string",
        "format": "date-time"
      },
      "motivo": {
        "type": "string"
      },
      "condicoes": {
        "$ref": "#/components/schemas/CondicoesContratadasResponse"
      },
      "beneficioId": {
        "type": "string",
        "format": "uuid"
      },
      "percentualBeneficio": {
        "type": "number"
      },
      "remarcadaDeId": {
        "type": "string",
        "format": "uuid"
      }
    }
  },
  "RemarcacaoRequest": {
    "type": "object",
    "properties": {
      "quadraId": {
        "type": "string",
        "format": "uuid"
      },
      "inicio": {
        "type": "string",
        "format": "date-time"
      }
    },
    "required": [
      "inicio",
      "quadraId"
    ]
  },
  "CheckoutOnlineResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "reserva": {
        "$ref": "#/components/schemas/ReservaResponse"
      },
      "metodo": {
        "type": "string",
        "enum": [
          "PIX",
          "CARTAO_CREDITO"
        ]
      },
      "estado": {
        "type": "string",
        "enum": [
          "CRIANDO",
          "AGUARDANDO_PAGAMENTO",
          "CRIACAO_INDETERMINADA",
          "FALHA_CRIACAO",
          "EXPIRADO",
          "CONCLUIDO"
        ]
      },
      "expiraEm": {
        "type": "string",
        "format": "date-time"
      },
      "urlPagamento": {
        "type": "string"
      },
      "ambiente": {
        "type": "string"
      },
      "recebimentos": {
        "type": "array",
        "items": {
          "$ref": "#/components/schemas/RecebimentoOnlineResponse"
        }
      },
      "avisoPagamento": {
        "type": "string"
      }
    }
  },
  "RecebimentoOnlineResponse": {
    "type": "object",
    "properties": {
      "valor": {
        "type": "number"
      },
      "metodo": {
        "type": "string",
        "enum": [
          "PIX",
          "CARTAO_CREDITO"
        ]
      },
      "situacao": {
        "type": "string",
        "enum": [
          "PAGO",
          "REEMBOLSO_PENDENTE",
          "SOLICITANDO_REEMBOLSO",
          "REEMBOLSO_EM_PROCESSAMENTO",
          "REEMBOLSO_INDETERMINADO",
          "REEMBOLSADO"
        ]
      },
      "confirmouReserva": {
        "type": "boolean"
      },
      "recebidoEm": {
        "type": "string",
        "format": "date-time"
      },
      "valorReembolso": {
        "type": "number"
      },
      "valorDevolvido": {
        "type": "number"
      },
      "valorRetido": {
        "type": "number"
      }
    }
  },
  "CancelamentoArenaResponse": {
    "type": "object",
    "properties": {
      "reservaId": {
        "type": "string",
        "format": "uuid"
      },
      "responsavelId": {
        "type": "string",
        "format": "uuid"
      },
      "motivo": {
        "type": "string"
      },
      "canceladaEm": {
        "type": "string",
        "format": "date-time"
      },
      "prazoEscolha": {
        "type": "string",
        "format": "date-time"
      },
      "decisao": {
        "type": "string",
        "enum": [
          "AGUARDANDO",
          "REEMBOLSO",
          "REMARCADA"
        ]
      },
      "novaReservaId": {
        "type": "string",
        "format": "uuid"
      }
    }
  },
  "NovaReservaOnlineRequest": {
    "type": "object",
    "properties": {
      "quadraId": {
        "type": "string",
        "format": "uuid"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32",
        "minimum": 1
      },
      "inicio": {
        "type": "string",
        "format": "date-time"
      },
      "metodo": {
        "type": "string",
        "enum": [
          "PIX",
          "CARTAO_CREDITO"
        ]
      },
      "quantidadeHoras": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      },
      "beneficioId": {
        "type": "string",
        "format": "uuid"
      }
    },
    "required": [
      "inicio",
      "quadraId",
      "esporteId"
    ]
  },
  "CancelarReservaOnlineRequest": {
    "type": "object",
    "properties": {
      "motivo": {
        "type": "string",
        "maxLength": 1000,
        "minLength": 0
      }
    },
    "required": [
      "motivo"
    ]
  },
  "CancelamentoPrevistoResponse": {
    "type": "object",
    "properties": {
      "permitido": {
        "type": "boolean"
      },
      "percentualReembolso": {
        "type": "integer",
        "format": "int32"
      },
      "valorPago": {
        "type": "number"
      },
      "valorReembolso": {
        "type": "number"
      },
      "valorRetido": {
        "type": "number"
      },
      "aviso": {
        "type": "string"
      }
    }
  },
  "PreviaReservaOnlineResponse": {
    "type": "object",
    "properties": {
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoUnitario": {
        "type": "number"
      },
      "duracaoMinutos": {
        "type": "integer",
        "format": "int32"
      },
      "precoIntegral": {
        "type": "number"
      },
      "valorAPagar": {
        "type": "number"
      },
      "desconto": {
        "type": "number"
      },
      "beneficioId": {
        "type": "string",
        "format": "uuid"
      },
      "cancelamento": {
        "$ref": "#/components/schemas/CancelamentoPrevistoResponse"
      },
      "avisoPagamento": {
        "type": "string"
      }
    }
  },
  "CancelamentoArenaRequest": {
    "type": "object",
    "properties": {
      "motivo": {
        "type": "string",
        "maxLength": 1000,
        "minLength": 0
      },
      "percentualBeneficio": {
        "type": "number",
        "maximum": 100,
        "minimum": 25
      },
      "validadeSemanas": {
        "type": "integer",
        "format": "int32",
        "maximum": 4,
        "minimum": 1
      }
    },
    "required": [
      "motivo"
    ]
  },
  "RecebimentoDinheiroRequest": {
    "type": "object",
    "properties": {
      "valor": {
        "type": "number",
        "minimum": 0
      }
    },
    "required": [
      "valor"
    ]
  },
  "ReservaPresencialResponse": {
    "type": "object",
    "properties": {
      "reserva": {
        "$ref": "#/components/schemas/ReservaResponse"
      },
      "registradaPor": {
        "type": "string",
        "format": "uuid"
      },
      "bloqueadaEm": {
        "type": "string",
        "format": "date-time"
      },
      "nomeCliente": {
        "type": "string"
      },
      "cpfCliente": {
        "type": "string"
      },
      "situacaoRecebimento": {
        "type": "string",
        "enum": [
          "PENDENTE",
          "RECEBIDO"
        ]
      },
      "valorRecebido": {
        "type": "number"
      },
      "recebidoPor": {
        "type": "string",
        "format": "uuid"
      },
      "recebidoEm": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "CancelamentoPresencialRequest": {
    "type": "object",
    "properties": {
      "motivo": {
        "type": "string",
        "maxLength": 1000,
        "minLength": 0
      }
    },
    "required": [
      "motivo"
    ]
  },
  "RegistroPresencialRequest": {
    "type": "object",
    "properties": {
      "quadraId": {
        "type": "string",
        "format": "uuid"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      },
      "modoInicio": {
        "type": "string",
        "enum": [
          "AGENDADO",
          "IMEDIATO"
        ]
      },
      "inicio": {
        "type": "string",
        "format": "date-time"
      },
      "nomeCliente": {
        "type": "string",
        "maxLength": 200,
        "minLength": 0
      },
      "cpfCliente": {
        "type": "string",
        "maxLength": 11,
        "minLength": 0
      },
      "quantidadeHoras": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      }
    },
    "required": [
      "modoInicio",
      "quadraId"
    ]
  },
  "ModalidadeRequest": {
    "type": "object",
    "properties": {
      "nome": {
        "type": "string",
        "maxLength": 50,
        "minLength": 2
      },
      "descricao": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      }
    },
    "required": [
      "nome"
    ]
  },
  "ModalidadeResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer",
        "format": "int32"
      },
      "nome": {
        "type": "string"
      },
      "descricao": {
        "type": "string"
      },
      "abrangencia": {
        "type": "string",
        "enum": [
          "GLOBAL",
          "ARENA"
        ]
      }
    }
  },
  "NovaAvaliacaoRequest": {
    "type": "object",
    "properties": {
      "reservaId": {
        "type": "string",
        "format": "uuid"
      },
      "nota": {
        "type": "integer",
        "format": "int32",
        "maximum": 5,
        "minimum": 1
      },
      "comentario": {
        "type": "string",
        "maxLength": 2000,
        "minLength": 0
      }
    },
    "required": [
      "nota",
      "reservaId"
    ]
  },
  "AvaliacaoResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "nota": {
        "type": "integer",
        "format": "int32"
      },
      "comentario": {
        "type": "string"
      },
      "criadaEm": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "RedefinirSenhaRequest": {
    "type": "object",
    "properties": {
      "token": {
        "type": "string",
        "minLength": 1
      },
      "senha": {
        "type": "string",
        "maxLength": 128,
        "minLength": 12
      }
    },
    "required": [
      "senha",
      "token"
    ]
  },
  "SolicitarRecuperacaoRequest": {
    "type": "object",
    "properties": {
      "email": {
        "type": "string",
        "format": "email",
        "maxLength": 255,
        "minLength": 0
      }
    },
    "required": [
      "email"
    ]
  },
  "RecuperacaoSolicitadaResponse": {
    "type": "object",
    "properties": {
      "mensagem": {
        "type": "string"
      }
    }
  },
  "LoginRequest": {
    "type": "object",
    "properties": {
      "email": {
        "type": "string",
        "format": "email",
        "maxLength": 255,
        "minLength": 0
      },
      "senha": {
        "type": "string",
        "maxLength": 128,
        "minLength": 0
      }
    },
    "required": [
      "email",
      "senha"
    ]
  },
  "AcessoResponse": {
    "type": "object",
    "properties": {
      "usuarioId": {
        "type": "string",
        "format": "uuid"
      },
      "email": {
        "type": "string"
      },
      "papeis": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "ATLETA",
            "PROPRIETARIO",
            "ADMINISTRADOR"
          ]
        }
      },
      "token": {
        "type": "string"
      },
      "tipoToken": {
        "type": "string"
      },
      "expiraEm": {
        "type": "string",
        "format": "date-time"
      }
    }
  },
  "CadastroProprietarioRequest": {
    "type": "object",
    "properties": {
      "email": {
        "type": "string",
        "format": "email",
        "maxLength": 255,
        "minLength": 0
      },
      "senha": {
        "type": "string",
        "maxLength": 128,
        "minLength": 12
      },
      "razaoSocial": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "tipoDocumento": {
        "type": "string",
        "enum": [
          "CPF",
          "CNPJ"
        ]
      },
      "numeroDocumento": {
        "type": "string",
        "maxLength": 14,
        "minLength": 0
      },
      "telefone": {
        "type": "string",
        "maxLength": 20,
        "minLength": 0
      }
    },
    "required": [
      "email",
      "numeroDocumento",
      "razaoSocial",
      "senha",
      "tipoDocumento"
    ]
  },
  "CadastroAtletaRequest": {
    "type": "object",
    "properties": {
      "email": {
        "type": "string",
        "format": "email",
        "maxLength": 255,
        "minLength": 0
      },
      "senha": {
        "type": "string",
        "maxLength": 128,
        "minLength": 12
      },
      "nomeCompleto": {
        "type": "string",
        "maxLength": 150,
        "minLength": 0
      },
      "cpf": {
        "type": "string",
        "minLength": 1,
        "pattern": "[0-9]{11}"
      },
      "dataNascimento": {
        "type": "string",
        "format": "date"
      }
    },
    "required": [
      "cpf",
      "dataNascimento",
      "email",
      "nomeCompleto",
      "senha"
    ]
  },
  "RejeicaoProprietarioRequest": {
    "type": "object",
    "properties": {
      "motivo": {
        "type": "string",
        "maxLength": 1000,
        "minLength": 0
      }
    }
  },
  "PerfilResponse": {
    "type": "object",
    "properties": {
      "usuarioId": {
        "type": "string",
        "format": "uuid"
      },
      "email": {
        "type": "string"
      },
      "papeis": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "ATLETA",
            "PROPRIETARIO",
            "ADMINISTRADOR"
          ]
        }
      },
      "nomeAtleta": {
        "type": "string"
      },
      "razaoSocial": {
        "type": "string"
      }
    }
  },
  "BeneficioReservaResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "reservaOrigemId": {
        "type": "string",
        "format": "uuid"
      },
      "percentual": {
        "type": "number"
      },
      "concedidoEm": {
        "type": "string",
        "format": "date-time"
      },
      "expiraEm": {
        "type": "string",
        "format": "date-time"
      },
      "reservaRetidaId": {
        "type": "string",
        "format": "uuid"
      },
      "reservaConsumidaId": {
        "type": "string",
        "format": "uuid"
      }
    }
  },
  "SaudeResponse": {
    "type": "object",
    "properties": {
      "aplicacao": {
        "type": "string"
      },
      "estado": {
        "type": "string"
      }
    }
  },
  "EnderecoGeocodificadoResponse": {
    "type": "object",
    "properties": {
      "enderecoFormatado": {
        "type": "string"
      },
      "latitude": {
        "type": "number"
      },
      "longitude": {
        "type": "number"
      },
      "fusoHorario": {
        "type": "string"
      }
    }
  },
  "ReputacaoResponse": {
    "type": "object",
    "properties": {
      "recursoId": {
        "type": "string",
        "format": "uuid"
      },
      "media": {
        "type": "number"
      },
      "quantidadeAvaliacoes": {
        "type": "integer",
        "format": "int64"
      }
    }
  },
  "DisponibilidadeResponse": {
    "type": "object",
    "properties": {
      "inicio": {
        "type": "string",
        "format": "date-time"
      },
      "fim": {
        "type": "string",
        "format": "date-time"
      },
      "preco": {
        "type": "number"
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "duracaoMinutos": {
        "type": "integer",
        "format": "int32"
      }
    }
  },
  "BuscaQuadrasRequest": {
    "type": "object",
    "properties": {
      "latitude": {
        "type": "number",
        "maximum": 90,
        "minimum": -90
      },
      "longitude": {
        "type": "number",
        "maximum": 180,
        "minimum": -180
      },
      "inicio": {
        "type": "string",
        "format": "date-time"
      },
      "fim": {
        "type": "string",
        "format": "date-time"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32",
        "minimum": 0
      },
      "raioKm": {
        "type": "number",
        "maximum": 100,
        "minimum": 0
      },
      "precoMin": {
        "type": "number",
        "minimum": 0
      },
      "precoMax": {
        "type": "number",
        "minimum": 0
      },
      "bairro": {
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "modalidade": {
        "type": "string",
        "maxLength": 50,
        "minLength": 0
      }
    },
    "required": [
      "fim",
      "inicio",
      "latitude",
      "longitude"
    ]
  },
  "BuscaQuadraResponse": {
    "type": "object",
    "properties": {
      "quadraId": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "nomeArena": {
        "type": "string"
      },
      "nomeQuadra": {
        "type": "string"
      },
      "distanciaKm": {
        "type": "number"
      },
      "precoHora": {
        "type": "number"
      },
      "iluminada": {
        "type": "boolean"
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoUnitario": {
        "type": "number"
      },
      "duracaoSessaoMinutos": {
        "type": "integer",
        "format": "int32"
      },
      "fotoUrl": {
        "type": "string"
      }
    }
  },
  "QuadraResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "arenaId": {
        "type": "string",
        "format": "uuid"
      },
      "nome": {
        "type": "string"
      },
      "descricao": {
        "type": "string"
      },
      "tipoPiso": {
        "type": "string"
      },
      "coberta": {
        "type": "boolean"
      },
      "precoHora": {
        "type": "number"
      },
      "esporteId": {
        "type": "integer",
        "format": "int32"
      },
      "esporte": {
        "type": "string"
      },
      "iluminada": {
        "type": "boolean"
      },
      "unidadeCobranca": {
        "type": "string",
        "enum": [
          "POR_HORA",
          "POR_SESSAO"
        ]
      },
      "precoUnitario": {
        "type": "number"
      },
      "duracaoSessaoMinutos": {
        "type": "integer",
        "format": "int32"
      },
      "fotoUrl": {
        "type": "string"
      }
    }
  },
  "ProprietarioResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "razaoSocial": {
        "type": "string"
      },
      "situacao": {
        "type": "string",
        "enum": [
          "PENDENTE",
          "APROVADA",
          "REJEITADA"
        ]
      }
    }
  },
  "ArenaAdministrativaResponse": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string",
        "format": "uuid"
      },
      "nome": {
        "type": "string"
      },
      "endereco": {
        "type": "string"
      },
      "cidade": {
        "type": "string"
      },
      "estado": {
        "type": "string"
      },
      "proprietarioId": {
        "type": "string",
        "format": "uuid"
      },
      "situacao": {
        "type": "string",
        "enum": [
          "RASCUNHO",
          "EM_ANALISE",
          "PUBLICADA",
          "REJEITADA",
          "SUSPENSA"
        ]
      }
    }
  },
  "DesativacaoPerfilResponse": {
    "type": "object",
    "properties": {
      "perfilDesativado": {
        "type": "string",
        "enum": [
          "ATLETA",
          "PROPRIETARIO",
          "ADMINISTRADOR"
        ]
      },
      "contaDesativada": {
        "type": "boolean"
      },
      "perfisRestantes": {
        "type": "array",
        "items": {
          "type": "string",
          "enum": [
            "ATLETA",
            "PROPRIETARIO",
            "ADMINISTRADOR"
          ]
        }
      }
    }
  }
};
export const routes: Route[] = [
  {
    "path": "/usuarios/eu/proprietario",
    "method": "GET",
    "id": "consultarProprietario",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/proprietario",
    "method": "PUT",
    "id": "atualizarProprietario",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/AtualizarProprietarioRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/proprietario",
    "method": "POST",
    "id": "adicionarProprietario",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/AdicionarProprietarioRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/proprietario",
    "method": "DELETE",
    "id": "desativarProprietario",
    "public": false,
    "parameters": [
      {
        "name": "versao",
        "in": "query",
        "required": true,
        "schema": {
          "type": "integer",
          "format": "int64",
          "minimum": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta",
    "method": "GET",
    "id": "consultarAtleta",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta",
    "method": "PUT",
    "id": "atualizarAtleta",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/AtualizarAtletaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta",
    "method": "POST",
    "id": "adicionarAtleta",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/AdicionarAtletaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta",
    "method": "DELETE",
    "id": "desativarAtleta",
    "public": false,
    "parameters": [
      {
        "name": "versao",
        "in": "query",
        "required": true,
        "schema": {
          "type": "integer",
          "format": "int64",
          "minimum": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta/interesses",
    "method": "PUT",
    "id": "interesses",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/AtualizarInteressesRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta/foto",
    "method": "GET",
    "id": "foto",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta/foto",
    "method": "PUT",
    "id": "foto_1",
    "public": false,
    "parameters": [
      {
        "name": "versao",
        "in": "query",
        "required": true,
        "schema": {
          "type": "integer",
          "format": "int64",
          "minimum": 0
        }
      }
    ],
    "multipart": true,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/atleta/foto",
    "method": "DELETE",
    "id": "removerFoto",
    "public": false,
    "parameters": [
      {
        "name": "versao",
        "in": "query",
        "required": true,
        "schema": {
          "type": "integer",
          "format": "int64",
          "minimum": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}",
    "method": "GET",
    "id": "consultarQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}",
    "method": "PUT",
    "id": "atualizarQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/QuadraRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}",
    "method": "DELETE",
    "id": "excluirQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}/horarios",
    "method": "GET",
    "id": "horarios",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}/horarios",
    "method": "PUT",
    "id": "definirHorarios",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/HorarioRequest"
      }
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}",
    "method": "GET",
    "id": "arena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}",
    "method": "PUT",
    "id": "atualizarArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/ArenaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}",
    "method": "DELETE",
    "id": "excluirArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{arena}/configuracao-reservas",
    "method": "GET",
    "id": "consultar",
    "public": false,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{arena}/configuracao-reservas",
    "method": "PUT",
    "id": "atualizar",
    "public": false,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/ConfiguracaoReservasRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/webhooks/asaas",
    "method": "POST",
    "id": "receber",
    "public": true,
    "parameters": [
      {
        "name": "asaas-access-token",
        "in": "header",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/AsaasWebhookRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas",
    "method": "POST",
    "id": "solicitar",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": true
  },
  {
    "path": "/reservas/{reserva}/cancelamento-arena/remarcar",
    "method": "POST",
    "id": "remarcar",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/RemarcacaoRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/{reserva}/cancelamento-arena/reembolso",
    "method": "POST",
    "id": "reembolsar",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online",
    "method": "POST",
    "id": "iniciar",
    "public": false,
    "parameters": [
      {
        "name": "Idempotency-Key",
        "in": "header",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/NovaReservaOnlineRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online/{checkout}/sincronizar",
    "method": "POST",
    "id": "sincronizar",
    "public": false,
    "parameters": [
      {
        "name": "checkout",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online/{checkout}/cancelar",
    "method": "POST",
    "id": "cancelar",
    "public": false,
    "parameters": [
      {
        "name": "checkout",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/CancelarReservaOnlineRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online/previa",
    "method": "POST",
    "id": "prever",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/NovaReservaOnlineRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas/{reserva}/concluir",
    "method": "POST",
    "id": "concluir",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas/{reserva}/cancelar-online",
    "method": "POST",
    "id": "cancelar_1",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/CancelamentoArenaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas/{reserva}/ausencia",
    "method": "POST",
    "id": "ausencia",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas-presenciais/{reserva}/recebimento-dinheiro",
    "method": "POST",
    "id": "receber_1",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/RecebimentoDinheiroRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas-presenciais/{reserva}/cancelar",
    "method": "POST",
    "id": "cancelar_2",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/CancelamentoPresencialRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}/reativar",
    "method": "POST",
    "id": "reativarQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/quadras/{id}/pausar",
    "method": "POST",
    "id": "pausarQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas",
    "method": "GET",
    "id": "arenas",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas",
    "method": "POST",
    "id": "criarArena",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/ArenaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}/reativar",
    "method": "POST",
    "id": "reativarArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}/quadras",
    "method": "GET",
    "id": "quadras",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}/quadras",
    "method": "POST",
    "id": "criarQuadra",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/QuadraRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}/pausar",
    "method": "POST",
    "id": "pausarArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{arena}/reservas-presenciais",
    "method": "POST",
    "id": "registrar",
    "public": false,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/RegistroPresencialRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{arena}/modalidades",
    "method": "GET",
    "id": "listar",
    "public": false,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "nome",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{arena}/modalidades",
    "method": "POST",
    "id": "disponibilizar",
    "public": false,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/ModalidadeRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/avaliacoes",
    "method": "POST",
    "id": "registrar_1",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/NovaAvaliacaoRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/redefinir-senha",
    "method": "POST",
    "id": "redefinir",
    "public": true,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/RedefinirSenhaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/recuperar-senha",
    "method": "POST",
    "id": "solicitar_1",
    "public": true,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/SolicitarRecuperacaoRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/logout",
    "method": "POST",
    "id": "logout",
    "public": false,
    "parameters": [
      {
        "name": "Authorization",
        "in": "header",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/login",
    "method": "POST",
    "id": "login",
    "public": true,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/LoginRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/cadastro-proprietario",
    "method": "POST",
    "id": "cadastrarProprietario",
    "public": true,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/CadastroProprietarioRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/autenticacao/cadastro-atleta",
    "method": "POST",
    "id": "cadastrarAtleta",
    "public": true,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/CadastroAtletaRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/proprietarios/{id}/rejeitar",
    "method": "POST",
    "id": "rejeitarProprietario",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "body": {
      "$ref": "#/components/schemas/RejeicaoProprietarioRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/proprietarios/{id}/aprovar",
    "method": "POST",
    "id": "aprovarProprietario",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/modalidades",
    "method": "GET",
    "id": "listar_1",
    "public": false,
    "parameters": [
      {
        "name": "nome",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/modalidades",
    "method": "POST",
    "id": "cadastrar",
    "public": false,
    "parameters": [],
    "body": {
      "$ref": "#/components/schemas/ModalidadeRequest"
    },
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/arenas/{id}/rejeitar",
    "method": "POST",
    "id": "rejeitarArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/arenas/{id}/aprovar",
    "method": "POST",
    "id": "aprovarArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu",
    "method": "GET",
    "id": "consultar_1",
    "public": false,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/usuarios/eu/beneficios",
    "method": "GET",
    "id": "beneficios",
    "public": false,
    "parameters": [
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/saude",
    "method": "GET",
    "id": "verificar",
    "public": true,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/{reserva}/cancelamento-arena",
    "method": "GET",
    "id": "consultar_2",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/{id}",
    "method": "GET",
    "id": "consultar_3",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online/{checkout}",
    "method": "GET",
    "id": "consultar_4",
    "public": false,
    "parameters": [
      {
        "name": "checkout",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/online/{checkout}/previa-cancelamento",
    "method": "GET",
    "id": "preverCancelamento",
    "public": false,
    "parameters": [
      {
        "name": "checkout",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/reservas/minhas",
    "method": "GET",
    "id": "minhas",
    "public": false,
    "parameters": [
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/localizacao/geocodificar",
    "method": "GET",
    "id": "buscar",
    "public": false,
    "parameters": [
      {
        "name": "endereco",
        "in": "query",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/reservas-presenciais/{reserva}",
    "method": "GET",
    "id": "consultar_5",
    "public": false,
    "parameters": [
      {
        "name": "reserva",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/gestao/arenas/{id}/reservas",
    "method": "GET",
    "id": "daArena",
    "public": false,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/quadras/{quadra}/reputacao",
    "method": "GET",
    "id": "quadra",
    "public": true,
    "parameters": [
      {
        "name": "quadra",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/quadras/{quadra}/avaliacoes",
    "method": "GET",
    "id": "daQuadra",
    "public": true,
    "parameters": [
      {
        "name": "quadra",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/quadras/{id}/disponibilidade",
    "method": "GET",
    "id": "disponibilidade",
    "public": true,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "data",
        "in": "query",
        "required": true,
        "schema": {
          "type": "string",
          "format": "date"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/quadras-disponiveis",
    "method": "GET",
    "id": "buscar_1",
    "public": true,
    "parameters": [
      {
        "name": "latitude",
        "in": "query",
        "required": true,
        "schema": {
          "type": "number",
          "maximum": 90,
          "minimum": -90
        }
      },
      {
        "name": "longitude",
        "in": "query",
        "required": true,
        "schema": {
          "type": "number",
          "maximum": 180,
          "minimum": -180
        }
      },
      {
        "name": "inicio",
        "in": "query",
        "required": true,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "fim",
        "in": "query",
        "required": true,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "esporteId",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "minimum": 0
        }
      },
      {
        "name": "raioKm",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "maximum": 100,
          "minimum": 0
        }
      },
      {
        "name": "precoMin",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "minimum": 0
        }
      },
      {
        "name": "precoMax",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "minimum": 0
        }
      },
      {
        "name": "bairro",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "maxLength": 100,
          "minLength": 0
        }
      },
      {
        "name": "unidadeCobranca",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "POR_HORA",
            "POR_SESSAO"
          ]
        }
      },
      {
        "name": "modalidade",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "maxLength": 50,
          "minLength": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/modalidades",
    "method": "GET",
    "id": "listar_2",
    "public": true,
    "parameters": [
      {
        "name": "nome",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/esportes",
    "method": "GET",
    "id": "esportes",
    "public": true,
    "parameters": [],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/busca",
    "method": "GET",
    "id": "buscarArenas",
    "public": true,
    "parameters": [
      {
        "name": "termo",
        "in": "query",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "cidade",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/arenas",
    "method": "GET",
    "id": "arenas_1",
    "public": true,
    "parameters": [
      {
        "name": "nome",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "cidade",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "default": ""
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/arenas/{id}",
    "method": "GET",
    "id": "arena_1",
    "public": true,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/arenas/{id}/quadras",
    "method": "GET",
    "id": "quadras_1",
    "public": true,
    "parameters": [
      {
        "name": "id",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/arenas/{arena}/reputacao",
    "method": "GET",
    "id": "arena_2",
    "public": true,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/catalogo/arenas/{arena}/avaliacoes",
    "method": "GET",
    "id": "daArena_1",
    "public": true,
    "parameters": [
      {
        "name": "arena",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/proprietarios",
    "method": "GET",
    "id": "proprietarios",
    "public": false,
    "parameters": [
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  },
  {
    "path": "/administracao/arenas",
    "method": "GET",
    "id": "arenas_2",
    "public": false,
    "parameters": [
      {
        "name": "pagina",
        "in": "query",
        "required": false,
        "schema": {
          "type": "integer",
          "format": "int32",
          "default": 0
        }
      }
    ],
    "multipart": false,
    "deprecated": false
  }
];
export type AtualizarProprietarioRequest = { razaoSocial: string; nomeFantasia?: string; telefone?: string; versao: number };
export type ProprietarioDetalhadoResponse = { usuarioId?: string; razaoSocial?: string; nomeFantasia?: string; tipoDocumento?: "CPF" | "CNPJ"; numeroDocumento?: string; telefone?: string; situacao?: "PENDENTE" | "APROVADA" | "REJEITADA"; motivoValidacao?: string; versao?: number; criadoEm?: string; atualizadoEm?: string };
export type AtualizarAtletaRequest = { nomeCompleto: string; versao: number };
export type AtletaDetalhadoResponse = { usuarioId?: string; nomeCompleto?: string; cpf?: string; dataNascimento?: string; versao?: number; criadoEm?: string; atualizadoEm?: string; fotoUrl?: string; esporteIds?: (number)[] };
export type AtualizarInteressesRequest = { esporteIds: (number)[]; versao: number };
export type FotoPrincipalResponse = { fotoUrl?: string; fotoGestaoUrl?: string; versaoFoto?: number };
export type QuadraRequest = { nome: string; descricao?: string; tipoPiso?: string; coberta?: boolean; esporteId?: number; precoHora?: number; esporteIds?: (number)[]; iluminada?: boolean; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoSessao?: number; duracaoSessaoMinutos?: number };
export type EsporteResponse = { id?: number; nome?: string };
export type QuadraGerenciadaResponse = { id?: string; arenaId?: string; nome?: string; descricao?: string; tipoPiso?: string; coberta?: boolean; precoHora?: number; esporteId?: number; esporte?: string; ativa?: boolean; modalidades?: (EsporteResponse)[]; iluminada?: boolean; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoUnitario?: number; duracaoSessaoMinutos?: number; fotoUrl?: string };
export type HorarioRequest = { diaDaSemana: number; horaInicio: string; horaFim: string };
export type HorarioResponse = { diaDaSemana?: number; horaInicio?: string; horaFim?: string };
export type ArenaRequest = { nome: string; descricao?: string; endereco: string; bairro?: string; cidade: string; estado: string; latitude: number; longitude: number; fusoHorario?: string; telefoneContato?: string };
export type ArenaResponse = { id?: string; nome?: string; descricao?: string; endereco?: string; bairro?: string; cidade?: string; estado?: string; latitude?: number; longitude?: number; fusoHorario?: string; telefoneContato?: string; situacao?: "RASCUNHO" | "EM_ANALISE" | "PUBLICADA" | "REJEITADA" | "SUSPENSA"; proprietarioId?: string; ativa?: boolean; fotoUrl?: string };
export type ConfiguracaoReservasRequest = { antecedenciaMinutos: number };
export type ConfiguracaoReservasResponse = { arenaId?: string; antecedenciaMinutos?: number };
export type AsaasWebhookRequest = { id: string; event: string; checkout?: Checkout; payment?: Payment };
export type Checkout = { id: string; externalReference?: string };
export type Payment = { id: string };
export type AdicionarProprietarioRequest = { razaoSocial: string; tipoDocumento: "CPF" | "CNPJ"; numeroDocumento: string; telefone?: string };
export type CadastroResponse = { usuarioId?: string; papeis?: ("ATLETA" | "PROPRIETARIO" | "ADMINISTRADOR")[] };
export type AdicionarAtletaRequest = { nomeCompleto: string; cpf: string; dataNascimento: string };
export type CondicoesContratadasResponse = { unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoUnitario?: number; duracaoMinutos?: number; precoIntegral?: number };
export type ReservaResponse = { id?: string; quadraId?: string; atletaId?: string; arenaId?: string; nomeArena?: string; nomeQuadra?: string; esporteId?: number; inicio?: string; fim?: string; status?: "PAGAMENTO_PENDENTE" | "CONFIRMADA" | "CONCLUIDA" | "EXPIRADA" | "CANCELADA_PELO_ATLETA" | "CANCELADA_PELO_PROPRIETARIO" | "AUSENCIA" | "SOLICITADA" | "REJEITADA"; modalidadeReserva?: "ONLINE" | "PRESENCIAL"; precoTotal?: number; criadoEm?: string; confirmadaEm?: string; motivo?: string; condicoes?: CondicoesContratadasResponse; beneficioId?: string; percentualBeneficio?: number; remarcadaDeId?: string };
export type RemarcacaoRequest = { quadraId: string; inicio: string };
export type CheckoutOnlineResponse = { id?: string; reserva?: ReservaResponse; metodo?: "PIX" | "CARTAO_CREDITO"; estado?: "CRIANDO" | "AGUARDANDO_PAGAMENTO" | "CRIACAO_INDETERMINADA" | "FALHA_CRIACAO" | "EXPIRADO" | "CONCLUIDO"; expiraEm?: string; urlPagamento?: string; ambiente?: string; recebimentos?: (RecebimentoOnlineResponse)[]; avisoPagamento?: string };
export type RecebimentoOnlineResponse = { valor?: number; metodo?: "PIX" | "CARTAO_CREDITO"; situacao?: "PAGO" | "REEMBOLSO_PENDENTE" | "SOLICITANDO_REEMBOLSO" | "REEMBOLSO_EM_PROCESSAMENTO" | "REEMBOLSO_INDETERMINADO" | "REEMBOLSADO"; confirmouReserva?: boolean; recebidoEm?: string; valorReembolso?: number; valorDevolvido?: number; valorRetido?: number };
export type CancelamentoArenaResponse = { reservaId?: string; responsavelId?: string; motivo?: string; canceladaEm?: string; prazoEscolha?: string; decisao?: "AGUARDANDO" | "REEMBOLSO" | "REMARCADA"; novaReservaId?: string };
export type NovaReservaOnlineRequest = { quadraId: string; esporteId: number; inicio: string; metodo?: "PIX" | "CARTAO_CREDITO"; quantidadeHoras?: number; beneficioId?: string };
export type CancelarReservaOnlineRequest = { motivo: string };
export type CancelamentoPrevistoResponse = { permitido?: boolean; percentualReembolso?: number; valorPago?: number; valorReembolso?: number; valorRetido?: number; aviso?: string };
export type PreviaReservaOnlineResponse = { unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoUnitario?: number; duracaoMinutos?: number; precoIntegral?: number; valorAPagar?: number; desconto?: number; beneficioId?: string; cancelamento?: CancelamentoPrevistoResponse; avisoPagamento?: string };
export type CancelamentoArenaRequest = { motivo: string; percentualBeneficio?: number; validadeSemanas?: number };
export type RecebimentoDinheiroRequest = { valor: number };
export type ReservaPresencialResponse = { reserva?: ReservaResponse; registradaPor?: string; bloqueadaEm?: string; nomeCliente?: string; cpfCliente?: string; situacaoRecebimento?: "PENDENTE" | "RECEBIDO"; valorRecebido?: number; recebidoPor?: string; recebidoEm?: string };
export type CancelamentoPresencialRequest = { motivo: string };
export type RegistroPresencialRequest = { quadraId: string; esporteId?: number; modoInicio: "AGENDADO" | "IMEDIATO"; inicio?: string; nomeCliente?: string; cpfCliente?: string; quantidadeHoras?: number };
export type ModalidadeRequest = { nome: string; descricao?: string };
export type ModalidadeResponse = { id?: number; nome?: string; descricao?: string; abrangencia?: "GLOBAL" | "ARENA" };
export type NovaAvaliacaoRequest = { reservaId: string; nota: number; comentario?: string };
export type AvaliacaoResponse = { id?: string; arenaId?: string; nota?: number; comentario?: string; criadaEm?: string };
export type RedefinirSenhaRequest = { token: string; senha: string };
export type SolicitarRecuperacaoRequest = { email: string };
export type RecuperacaoSolicitadaResponse = { mensagem?: string };
export type LoginRequest = { email: string; senha: string };
export type AcessoResponse = { usuarioId?: string; email?: string; papeis?: ("ATLETA" | "PROPRIETARIO" | "ADMINISTRADOR")[]; token?: string; tipoToken?: string; expiraEm?: string };
export type CadastroProprietarioRequest = { email: string; senha: string; razaoSocial: string; tipoDocumento: "CPF" | "CNPJ"; numeroDocumento: string; telefone?: string };
export type CadastroAtletaRequest = { email: string; senha: string; nomeCompleto: string; cpf: string; dataNascimento: string };
export type RejeicaoProprietarioRequest = { motivo?: string };
export type PerfilResponse = { usuarioId?: string; email?: string; papeis?: ("ATLETA" | "PROPRIETARIO" | "ADMINISTRADOR")[]; nomeAtleta?: string; razaoSocial?: string };
export type BeneficioReservaResponse = { id?: string; arenaId?: string; reservaOrigemId?: string; percentual?: number; concedidoEm?: string; expiraEm?: string; reservaRetidaId?: string; reservaConsumidaId?: string };
export type SaudeResponse = { aplicacao?: string; estado?: string };
export type EnderecoGeocodificadoResponse = { enderecoFormatado?: string; latitude?: number; longitude?: number; fusoHorario?: string };
export type ReputacaoResponse = { recursoId?: string; media?: number; quantidadeAvaliacoes?: number };
export type DisponibilidadeResponse = { inicio?: string; fim?: string; preco?: number; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; duracaoMinutos?: number };
export type BuscaQuadrasRequest = { latitude: number; longitude: number; inicio: string; fim: string; esporteId?: number; raioKm?: number; precoMin?: number; precoMax?: number; bairro?: string; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; modalidade?: string };
export type BuscaQuadraResponse = { quadraId?: string; arenaId?: string; nomeArena?: string; nomeQuadra?: string; distanciaKm?: number; precoHora?: number; iluminada?: boolean; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoUnitario?: number; duracaoSessaoMinutos?: number; fotoUrl?: string };
export type QuadraResponse = { id?: string; arenaId?: string; nome?: string; descricao?: string; tipoPiso?: string; coberta?: boolean; precoHora?: number; esporteId?: number; esporte?: string; iluminada?: boolean; unidadeCobranca?: "POR_HORA" | "POR_SESSAO"; precoUnitario?: number; duracaoSessaoMinutos?: number; fotoUrl?: string };
export type ProprietarioResponse = { id?: string; razaoSocial?: string; situacao?: "PENDENTE" | "APROVADA" | "REJEITADA" };
export type ArenaAdministrativaResponse = { id?: string; nome?: string; endereco?: string; cidade?: string; estado?: string; proprietarioId?: string; situacao?: "RASCUNHO" | "EM_ANALISE" | "PUBLICADA" | "REJEITADA" | "SUSPENSA" };
export type DesativacaoPerfilResponse = { perfilDesativado?: "ATLETA" | "PROPRIETARIO" | "ADMINISTRADOR"; contaDesativada?: boolean; perfisRestantes?: ("ATLETA" | "PROPRIETARIO" | "ADMINISTRADOR")[] };
