package com.codearena.rest;

import com.codearena.dto.ClassDto;
import com.codearena.model.User;
import com.codearena.service.ClassService;
import com.codearena.service.CurrentUserService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.List;

@Path("/me/classes")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed("STUDENT")
public class MeClassesResource {

    @Inject
    private ClassService classService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    @RolesAllowed("STUDENT")
    public List<ClassDto> listMyClasses(@Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return classService.listMyClasses(currentUser);
    }
}
