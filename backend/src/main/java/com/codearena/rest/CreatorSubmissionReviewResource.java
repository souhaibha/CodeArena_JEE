package com.codearena.rest;

import com.codearena.dto.ReviewSubmissionRequest;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.IntegrityService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/creator/submissions")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"TEACHER", "ADMIN"})
public class CreatorSubmissionReviewResource {

    @Inject
    private CurrentUserService currentUserService;

    @Inject
    private IntegrityService integrityService;

    @POST
    @Path("/{id: \\d+}/review")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public Response reviewFlaggedSubmission(
            @PathParam("id") Long submissionId,
            ReviewSubmissionRequest body,
            @Context HttpServletRequest request
    ) {
        User actor = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        integrityService.reviewSubmission(submissionId, body, actor);
        return Response.noContent().build();
    }
}
