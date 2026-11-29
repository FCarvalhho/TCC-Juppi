package com.Juppi.serve.comum.dominio;

import java.util.function.Supplier;

/** Fronteira transacional; a aplicação não conhece JDBC nem TransactionTemplate. */
public interface UnidadeDeTrabalho {
    <T> T executar(Supplier<T> operacao);
}
