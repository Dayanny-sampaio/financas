package com.financas.meta;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Entity
public class Meta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private BigDecimal valorTotal;
    private BigDecimal valorGuardado;
    private String modalidade; // URGENTE, EQUILIBRADO ou TRANQUILO
    private String prazo;
    private String prioridade;
}