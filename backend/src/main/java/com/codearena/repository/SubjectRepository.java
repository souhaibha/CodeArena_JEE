package com.codearena.repository;

import com.codearena.model.Subject;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;
import java.util.Optional;

@Stateless
public class SubjectRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public List<Subject> findAllOrderByName() {
        return em.createQuery("SELECT s FROM Subject s ORDER BY LOWER(s.name) ASC, s.id ASC", Subject.class)
                .getResultList();
    }

    public Optional<Subject> findById(Long id) {
        if (id == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(em.find(Subject.class, id));
    }

    public Optional<Subject> findByNameIgnoreCase(String name) {
        if (name == null) {
            return Optional.empty();
        }
        List<Subject> results = em.createQuery(
                        "SELECT s FROM Subject s WHERE LOWER(s.name) = LOWER(:name)",
                        Subject.class)
                .setParameter("name", name.trim())
                .getResultList();
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    public Subject save(Subject subject) {
        if (subject.getId() == null) {
            em.persist(subject);
            return subject;
        }
        return em.merge(subject);
    }
}
