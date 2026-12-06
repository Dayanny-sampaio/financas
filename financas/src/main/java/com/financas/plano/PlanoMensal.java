package com.financas.plano;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Entity
public class PlanoMensal {
    @Id
    private String mes; // ex: "2026-12"
    private BigDecimal orcamento;
    private BigDecimal economia;
}