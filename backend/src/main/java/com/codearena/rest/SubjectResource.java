package com.codearena.rest;

import com.codearena.dto.SubjectDto;
import com.codearena.dto.SubjectUpsertRequest;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.SubjectService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;

@Path("/subjects")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class SubjectResource {

    @Inject
    private SubjectService subjectService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    @RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
    public List<SubjectDto> listSubjects(@Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return subjectService.list(currentUser);
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public Response createSubject(SubjectUpsertRequest body, @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        SubjectDto created = subjectService.create(currentUser, body != null ? body.name() : null);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PATCH
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public SubjectDto renameSubject(
            @PathParam("id") Long id,
            SubjectUpsertRequest body,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return subjectService.rename(currentUser, id, body != null ? body.name() : null);
    }
}
