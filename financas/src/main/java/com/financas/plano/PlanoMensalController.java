package com.financas.plano;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/plano")
public class PlanoMensalController {

    private final PlanoMensalRepository repo;

    public PlanoMensalController(PlanoMensalRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<PlanoMensal> listar() { return repo.findAll(); }

    @PutMapping("/{mes}")
    public PlanoMensal salvar(@PathVariable String mes, @RequestBody PlanoMensal p) {
        p.setMes(mes);
        return repo.save(p);
    }
}