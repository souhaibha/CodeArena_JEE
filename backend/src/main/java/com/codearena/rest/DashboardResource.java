package com.codearena.rest;

import com.codearena.dto.AdminDashboardDto;
import com.codearena.dto.StudentDashboardDto;
import com.codearena.dto.TeacherDashboardDto;
import com.codearena.model.Role;
import com.codearena.service.CurrentUserService;
import com.codearena.service.DashboardService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/dashboard")
@Produces(MediaType.APPLICATION_JSON)
public class DashboardResource {
    @Inject private DashboardService service;
    @Inject private CurrentUserService currentUserService;

    @GET @Path("/teacher") @RolesAllowed("TEACHER")
    public TeacherDashboardDto teacher(@Context HttpServletRequest request) {
        return service.teacher(currentUserService.requireRole(request, Role.TEACHER));
    }

    @GET @Path("/admin") @RolesAllowed("ADMIN")
    public AdminDashboardDto admin(@Context HttpServletRequest request) {
        return service.admin(currentUserService.requireRole(request, Role.ADMIN));
    }

    @GET @Path("/student") @RolesAllowed("STUDENT")
    public StudentDashboardDto student(@Context HttpServletRequest request) {
        return service.student(currentUserService.requireRole(request, Role.STUDENT));
    }
}
