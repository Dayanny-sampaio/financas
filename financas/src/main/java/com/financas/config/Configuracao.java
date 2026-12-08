package com.financas.config;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
public class Configuracao {
    @Id
    private Long id = 1L;

    private String nome;
    private String renda;
    private String orcamento;
    private String economia;
    private String saldoDinheiro;
    private String saldoPix;
}