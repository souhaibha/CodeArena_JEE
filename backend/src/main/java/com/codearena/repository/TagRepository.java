package com.codearena.repository;

import com.codearena.model.Tag;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;
import java.util.Optional;

@Stateless
public class TagRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public List<Tag> findAll() {
        return em.createQuery("SELECT t FROM Tag t ORDER BY t.name ASC", Tag.class)
                .getResultList();
    }

    public Optional<Tag> findById(Long id) {
        return Optional.ofNullable(em.find(Tag.class, id));
    }

    public Optional<Tag> findByName(String name) {
        if (name == null || name.isBlank()) {
            return Optional.empty();
        }
        List<Tag> results = em.createQuery(
                        "SELECT t FROM Tag t WHERE LOWER(t.name) = LOWER(:name)", Tag.class)
                .setParameter("name", name.trim())
                .setMaxResults(1)
                .getResultList();
        return results.stream().findFirst();
    }

    public Tag findOrCreate(String name) {
        String normalized = name.trim();
        return findByName(normalized).orElseGet(() -> {
            Tag tag = new Tag(normalized);
            em.persist(tag);
            em.flush();
            return tag;
        });
    }

    public Tag save(Tag tag) {
        if (tag.getId() == null) {
            em.persist(tag);
            return tag;
        }
        return em.merge(tag);
    }
}
