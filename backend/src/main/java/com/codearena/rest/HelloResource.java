package com.codearena.rest;

import jakarta.annotation.Resource;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Map;

@Path("/hello")
public class HelloResource {

    @Resource(lookup = "java:app/jdbc/CodeArenaDS")
    private DataSource dataSource;

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Map<String, Object> hello() throws Exception {
        String sql = "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            rs.next();
            int tablesCount = rs.getInt(1);
            return Map.of(
                    "status", "UP",
                    "message", "Hello from CodeArena!",
                    "tablesInDb", tablesCount
            );
        }
    }
}