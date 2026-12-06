package com.financas.meta;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/metas")
public class MetaController {

    private final MetaRepository repo;

    public MetaController(MetaRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Meta> listar() {
        return repo.findAll();
    }

    @PostMapping
    public Meta criar(@RequestBody Meta m) {
        return repo.save(m);
    }

    @PutMapping("/{id}")
    public Meta editar(@PathVariable Long id, @RequestBody Meta m) {
        m.setId(id);
        return repo.save(m);
    }

    @DeleteMapping("/{id}")
    public void excluir(@PathVariable Long id) {
        repo.deleteById(id);
    }
}