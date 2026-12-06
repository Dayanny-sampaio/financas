package com.financas.contas;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Entity
public class ContaFixa {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private BigDecimal valor;
    private Integer diaVencimento;
    private String categoria;
    private String mesPago; // ex: "2026-12" (mês em que foi paga por último)
    private Integer parcelasRestantes; // vazio = todo mês
}
