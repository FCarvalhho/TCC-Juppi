package com.Juppi.serve.comum.infraestrutura;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.function.Supplier;

@Component
public class TransacoesSpring implements UnidadeDeTrabalho {
    private final TransactionTemplate transacoes;

    public TransacoesSpring(PlatformTransactionManager gerenciador) {
        this.transacoes = new TransactionTemplate(gerenciador);
    }

    @Override
    public <T> T executar(Supplier<T> operacao) {
        return transacoes.execute(estado -> operacao.get());
    }
}
