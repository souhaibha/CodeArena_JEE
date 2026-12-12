package com.codearena.rest;

import com.codearena.dto.CreatorProblemDetailDto;
import com.codearena.dto.ProblemReviewRequest;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.ProblemWorkflowService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.List;

@Path("/admin/problems")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.WILDCARD)
@RequestScoped
@RolesAllowed("ADMIN")
public class AdminProblemResource {

    @Inject
    private ProblemWorkflowService workflowService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    public List<ProblemSummaryDto> listProblems(
            @QueryParam("status") @DefaultValue("PENDING") String status,
            @Context HttpServletRequest request
    ) {
        currentUserService.requireRole(request, Role.ADMIN);
        return workflowService.listAdminProblems(status);
    }

    @GET
    @Path("/{id: \\d+}")
    public CreatorProblemDetailDto getProblemForInspection(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        User admin = currentUserService.requireRole(request, Role.ADMIN);
        return workflowService.getCreatorProblem(id, admin);
    }

    @POST
    @Path("/{id: \\d+}/publish")
    public CreatorProblemDetailDto publish(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        currentUserService.requireRole(request, Role.ADMIN);
        return workflowService.publishProblem(id);
    }

    @POST
    @Path("/{id: \\d+}/reject")
    public CreatorProblemDetailDto reject(
            @PathParam("id") Long id,
            @Valid @NotNull ProblemReviewRequest body,
            @Context HttpServletRequest request
    ) {
        currentUserService.requireRole(request, Role.ADMIN);
        return workflowService.rejectProblem(id, body.reason());
    }

    @POST
    @Path("/{id: \\d+}/retire")
    public CreatorProblemDetailDto retire(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        currentUserService.requireRole(request, Role.ADMIN);
        return workflowService.retireProblem(id);
    }
}
