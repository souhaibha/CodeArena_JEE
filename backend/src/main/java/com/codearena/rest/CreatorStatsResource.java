package com.codearena.rest;

import com.codearena.dto.CreatorStatsDto;
import com.codearena.model.Role;
import com.codearena.model.User;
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

@Path("/creator/stats")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"TEACHER", "ADMIN"})
public class CreatorStatsResource {

    @Inject
    private StatsService statsService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    public CreatorStatsDto getStats(@Context HttpServletRequest request) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return statsService.getCreatorStats(creator);
    }
}
