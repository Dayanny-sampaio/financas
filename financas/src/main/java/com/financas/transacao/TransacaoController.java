package com.financas.transacao;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/transacoes")
@CrossOrigin(origins = "http://localhost:5173")
public class TransacaoController {

    private final TransacaoRepository repo;

    public TransacaoController(TransacaoRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Transacao> listar() {
        return repo.findAll();
    }

    @PostMapping
    public Transacao criar(@RequestBody Transacao t) {
        return repo.save(t);
    }

    @PutMapping("/{id}")
    public Transacao editar(@PathVariable Long id, @RequestBody Transacao t) {
        t.setId(id);
        return repo.save(t);
    }

    @DeleteMapping("/{id}")
    public void excluir(@PathVariable Long id) {
        repo.deleteById(id);
    }
}