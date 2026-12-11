package com.codearena.rest;

import com.codearena.dto.SubmissionDetailDto;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.SubmissionService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/submissions")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class SubmissionResource {

    @Inject
    private SubmissionService submissionService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    @Path("/{id: \\d+}")
    public SubmissionDetailDto getSubmission(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return submissionService.getSubmission(id, currentUser);
    }
}
