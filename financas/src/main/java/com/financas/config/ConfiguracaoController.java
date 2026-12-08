package com.financas.config;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/config")
public class ConfiguracaoController {

    private final ConfiguracaoRepository repo;

    public ConfiguracaoController(ConfiguracaoRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public Configuracao buscar() {
        return repo.findById(1L).orElse(new Configuracao());
    }

    @PutMapping
    public Configuracao salvar(@RequestBody Configuracao c) {
        c.setId(1L);
        return repo.save(c);
    }
}