package com.financas.contas;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/contas")
public class ContaFixaController {

    private final ContaFixaRepository repo;

    public ContaFixaController(ContaFixaRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<ContaFixa> listar() { return repo.findAll(); }

    @PostMapping
    public ContaFixa criar(@RequestBody ContaFixa c) { return repo.save(c); }

    @PutMapping("/{id}")
    public ContaFixa editar(@PathVariable Long id, @RequestBody ContaFixa c) {
        c.setId(id);
        return repo.save(c);
    }

    @DeleteMapping("/{id}")
    public void excluir(@PathVariable Long id) { repo.deleteById(id); }
}