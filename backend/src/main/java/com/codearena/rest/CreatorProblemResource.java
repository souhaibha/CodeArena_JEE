package com.codearena.rest;

import com.codearena.dto.CreatorProblemDetailDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.ProblemUpsertRequest;
import com.codearena.dto.TestCaseDto;
import com.codearena.dto.TestCaseUpsertRequest;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.ProblemWorkflowService;
import com.codearena.service.TestCaseService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;

@Path("/creator/problems")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"TEACHER", "ADMIN"})
public class CreatorProblemResource {

    @Inject
    private ProblemWorkflowService workflowService;

    @Inject
    private TestCaseService testCaseService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    public List<ProblemSummaryDto> listMyProblems(@Context HttpServletRequest request) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return workflowService.listCreatorProblems(creator);
    }

    @GET
    @Path("/{id: \\d+}")
    public CreatorProblemDetailDto getProblem(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return workflowService.getCreatorProblem(id, creator);
    }

    @POST
    public Response createProblem(
            @Valid @NotNull ProblemUpsertRequest body,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        CreatorProblemDetailDto created = workflowService.createProblem(body, creator);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PUT
    @Path("/{id: \\d+}")
    public CreatorProblemDetailDto updateProblem(
            @PathParam("id") Long id,
            @Valid @NotNull ProblemUpsertRequest body,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return workflowService.updateProblem(id, body, creator);
    }

    @DELETE
    @Path("/{id: \\d+}")
    public Response deleteDraftProblem(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        workflowService.deleteDraftProblem(id, creator);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id: \\d+}/test-cases")
    public Response addTestCase(
            @PathParam("id") Long problemId,
            @Valid @NotNull TestCaseUpsertRequest body,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        TestCaseDto created = testCaseService.addTestCase(problemId, body, creator);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PUT
    @Path("/{id: \\d+}/test-cases/{tcId: \\d+}")
    public TestCaseDto updateTestCase(
            @PathParam("id") Long problemId,
            @PathParam("tcId") Long tcId,
            @Valid @NotNull TestCaseUpsertRequest body,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return testCaseService.updateTestCase(problemId, tcId, body, creator);
    }

    @DELETE
    @Path("/{id: \\d+}/test-cases/{tcId: \\d+}")
    public Response deleteTestCase(
            @PathParam("id") Long problemId,
            @PathParam("tcId") Long tcId,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        testCaseService.deleteTestCase(problemId, tcId, creator);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id: \\d+}/submit-for-validation")
    @Consumes(MediaType.WILDCARD)
    public CreatorProblemDetailDto submitForValidation(
            @PathParam("id") Long problemId,
            @Context HttpServletRequest request
    ) {
        User creator = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return workflowService.submitForValidation(problemId, creator);
    }
}
