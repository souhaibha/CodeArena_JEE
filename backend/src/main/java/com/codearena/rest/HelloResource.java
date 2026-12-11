package com.codearena.rest;

import jakarta.annotation.security.PermitAll;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.util.Map;

@Path("/hello")
@PermitAll
public class HelloResource {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Map<String, Object> hello() {
        Number count = (Number) em.createNativeQuery(
                "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"
        ).getSingleResult();
        return Map.of(
                "status", "UP",
                "message", "Hello from CodeArena!",
                "tablesInDb", count.intValue()
        );
    }
}
