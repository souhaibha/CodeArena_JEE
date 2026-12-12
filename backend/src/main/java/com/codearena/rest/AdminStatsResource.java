package com.codearena.rest;

import com.codearena.dto.AdminStatsDto;
import com.codearena.model.Role;
import com.codearena.service.CurrentUserService;
import com.codearena.service.StatsService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/admin/stats")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed("ADMIN")
public class AdminStatsResource {

    @Inject
    private StatsService statsService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    public AdminStatsDto getStats(@Context HttpServletRequest request) {
        currentUserService.requireRole(request, Role.ADMIN);
        return statsService.getAdminStats();
    }
}
