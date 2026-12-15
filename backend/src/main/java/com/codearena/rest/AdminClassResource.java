package com.codearena.rest;

import com.codearena.dto.ClassDto;
import com.codearena.dto.ReassignTeacherRequest;
import com.codearena.model.User;
import com.codearena.service.ClassService;
import com.codearena.service.CurrentUserService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/admin/classes")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed("ADMIN")
public class AdminClassResource {

    @Inject
    private ClassService classService;

    @Inject
    private CurrentUserService currentUserService;

    @PATCH
    @Path("/{id}/teacher")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public ClassDto reassignTeacher(
            @PathParam("id") Long id,
            ReassignTeacherRequest body,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return classService.reassignTeacher(currentUser, id, body != null ? body.teacherId() : null);
    }
}
