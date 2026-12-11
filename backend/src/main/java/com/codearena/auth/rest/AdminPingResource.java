package com.codearena.auth.rest;

import jakarta.annotation.security.RolesAllowed;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;

/**
 * TODO: Remove this temporary endpoint once admin role verification is complete.
 */
@Path("/admin/ping")
@Produces(MediaType.APPLICATION_JSON)
public class AdminPingResource {

    @GET
    @RolesAllowed("ADMIN")
    public Response ping() {
        return Response.ok(Map.of("status", "ok")).build();
    }
}
