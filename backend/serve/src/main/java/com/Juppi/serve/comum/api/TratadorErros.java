package com.Juppi.serve.comum.api;

import com.Juppi.serve.comum.api.dto.ErroCampoResponse;
import com.Juppi.serve.comum.api.dto.ErroResponse;
import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import jakarta.validation.ConstraintViolationException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.jdbc.UncategorizedSQLException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

@RestControllerAdvice
public class TratadorErros {
    private static final Logger LOG = LoggerFactory.getLogger(TratadorErros.class);
    private final Clock relogio;

    public TratadorErros(Clock relogio) {
        this.relogio = relogio;
    }

    @ExceptionHandler({NoHandlerFoundException.class, NoResourceFoundException.class})
    public ResponseEntity<ErroResponse> rotaInexistente(Exception erro) {
        return resposta(
                HttpStatus.NOT_FOUND, CodigoErro.NAO_ENCONTRADO, "Rota não encontrada.", List.of());
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErroResponse> metodoInvalido(
            HttpRequestMethodNotSupportedException erro) {
        return resposta(
                HttpStatus.METHOD_NOT_ALLOWED,
                CodigoErro.ENTRADA_INVALIDA,
                "Método não permitido nesta rota.",
                List.of());
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErroResponse> conteudoInvalido(HttpMediaTypeNotSupportedException erro) {
        return resposta(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                CodigoErro.ENTRADA_INVALIDA,
                "Tipo de conteúdo não suportado.",
                List.of());
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<ErroResponse> formatoDeRespostaInvalido(
            HttpMediaTypeNotAcceptableException erro) {
        return resposta(
                HttpStatus.NOT_ACCEPTABLE,
                CodigoErro.ENTRADA_INVALIDA,
                "Formato de resposta não suportado.",
                List.of());
    }

    @ExceptionHandler(FalhaNegocio.class)
    public ResponseEntity<ErroResponse> negocio(FalhaNegocio erro) {
        return resposta(status(erro.codigo()), erro.codigo(), erro.getMessage(), List.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErroResponse> acesso(AccessDeniedException erro) {
        return resposta(
                HttpStatus.FORBIDDEN,
                CodigoErro.ACESSO_NEGADO,
                "Você não tem permissão para esta operação.",
                List.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponse> validacao(MethodArgumentNotValidException erro) {
        var campos =
                erro.getBindingResult().getFieldErrors().stream()
                        .map(e -> new ErroCampoResponse(e.getField(), e.getDefaultMessage()))
                        .toList();
        return resposta(
                HttpStatus.BAD_REQUEST,
                CodigoErro.ENTRADA_INVALIDA,
                "Dados de entrada inválidos.",
                campos);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErroResponse> validacaoColecao(ConstraintViolationException erro) {
        var campos =
                erro.getConstraintViolations().stream()
                        .map(e ->
                                new ErroCampoResponse(
                                        e.getPropertyPath().toString(), e.getMessage()))
                        .toList();
        return resposta(
                HttpStatus.BAD_REQUEST,
                CodigoErro.ENTRADA_INVALIDA,
                "Dados de entrada inválidos.",
                campos);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErroResponse> fotoMuitoGrande(MaxUploadSizeExceededException erro) {
        return resposta(
                HttpStatus.BAD_REQUEST,
                CodigoErro.ENTRADA_INVALIDA,
                "A foto deve ter até 2 MB.",
                List.of());
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MissingServletRequestParameterException.class,
        MissingRequestHeaderException.class,
        MissingServletRequestPartException.class,
        MethodArgumentTypeMismatchException.class,
        HandlerMethodValidationException.class
    })
    public ResponseEntity<ErroResponse> formato(Exception erro) {
        return resposta(
                HttpStatus.BAD_REQUEST,
                CodigoErro.ENTRADA_INVALIDA,
                "Formato ou parâmetro de entrada inválido.",
                List.of());
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<ErroResponse> concorrencia(PessimisticLockingFailureException erro) {
        return resposta(
                HttpStatus.CONFLICT,
                CodigoErro.CONFLITO,
                "O recurso foi alterado em outra operação. Atualize e tente novamente.",
                List.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErroResponse> integridade(DataIntegrityViolationException erro) {
        return resposta(
                HttpStatus.CONFLICT,
                CodigoErro.CONFLITO,
                "Cadastro duplicado ou restrição de integridade e disponibilidade.",
                List.of());
    }

    @ExceptionHandler(UncategorizedSQLException.class)
    public ResponseEntity<ErroResponse> sql(UncategorizedSQLException erro) {
        if ("P0001".equals(erro.getSQLException().getSQLState()))
            return resposta(
                    HttpStatus.CONFLICT,
                    CodigoErro.CONFLITO,
                    "Operação incompatível com a disponibilidade ou regra do cadastro.",
                    List.of());
        return inesperado(erro);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResponse> inesperado(Exception erro) {
        String identificador = UUID.randomUUID().toString();
        String estado =
                erro instanceof UncategorizedSQLException sql
                        ? sql.getSQLException().getSQLState()
                        : "indisponivel";
        // Mantém o ponto da falha sem registrar mensagens JDBC, valores rejeitados ou credenciais.
        var diagnostico =
                new RuntimeException(
                        "Falha interna; classe="
                                + erro.getClass().getName()
                                + "; SQLState="
                                + estado);
        diagnostico.setStackTrace(erro.getStackTrace());
        LOG.error("Falha inesperada. identificador={}", identificador, diagnostico);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .header("X-Request-Id", identificador)
                .body(
                        new ErroResponse(
                                "Não foi possível concluir a operação.",
                                relogio.instant(),
                                CodigoErro.FALHA_INTERNA,
                                List.of(),
                                identificador));
    }

    private ResponseEntity<ErroResponse> resposta(
            HttpStatus status, CodigoErro codigo, String mensagem, List<ErroCampoResponse> campos) {
        return ResponseEntity.status(status)
                .body(new ErroResponse(mensagem, relogio.instant(), codigo, campos, null));
    }

    private HttpStatus status(CodigoErro codigo) {
        return switch (codigo) {
            case ENTRADA_INVALIDA -> HttpStatus.BAD_REQUEST;
            case NAO_ENCONTRADO -> HttpStatus.NOT_FOUND;
            case ACESSO_NEGADO, EMAIL_NAO_CONFIRMADO -> HttpStatus.FORBIDDEN;
            case CONFLITO -> HttpStatus.CONFLICT;
            case CREDENCIAIS_INVALIDAS -> HttpStatus.UNAUTHORIZED;
            case FALHA_INTERNA -> HttpStatus.INTERNAL_SERVER_ERROR;
            case SERVICO_INDISPONIVEL -> HttpStatus.SERVICE_UNAVAILABLE;
        };
    }
}
