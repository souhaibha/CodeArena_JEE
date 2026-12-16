package com.codearena.rest;

import com.codearena.dto.AdminStudentDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.model.User;
import com.codearena.service.AdminStudentSearchService;
import com.codearena.service.CurrentUserService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/admin/students")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed("ADMIN")
public class AdminStudentsResource {
    @Inject private AdminStudentSearchService service;
    @Inject private CurrentUserService currentUserService;

    @GET
    @RolesAllowed("ADMIN")
    public PageResponseDto<AdminStudentDto> search(@QueryParam("query") String query,
                                                   @QueryParam("classId") Long classId,
                                                   @QueryParam("page") @DefaultValue("0") int page,
                                                   @Context HttpServletRequest request) {
        User caller = currentUserService.requireUser(request);
        return service.search(caller, query, classId, page);
    }
}
