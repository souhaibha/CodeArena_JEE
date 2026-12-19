package com.codearena.rest;

import com.codearena.dto.AttemptSignalDto;
import com.codearena.dto.AttemptSignalRequest;
import com.codearena.dto.CodeExecutionRequest;
import com.codearena.dto.LanguageDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ProblemDetailDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.RunResultDto;
import com.codearena.dto.SubmissionCreateResponseDto;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.IntegrityService;
import com.codearena.service.ProblemService;
import com.codearena.service.SubmissionService;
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
import jakarta.ws.rs.core.Response;

import java.util.List;

@Path("/problems")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class ProblemResource {

    @Inject
    private ProblemService problemService;

    @Inject
    private SubmissionService submissionService;

    @Inject
    private IntegrityService integrityService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    @RolesAllowed("STUDENT")
    public PageResponseDto<ProblemSummaryDto> listProblems(
            @QueryParam("difficulty") String difficulty,
            @QueryParam("tag") String tag,
            @QueryParam("q") String q,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("10") int size,
            @QueryParam("classId") Long classId,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        return problemService.listPublishedProblems(difficulty, tag, q, page, size, classId, user);
    }

    @GET
    @Path("/languages")
    public List<LanguageDto> listLanguages() {
        return problemService.listEnabledLanguages();
    }

    @GET
    @Path("/{id: \\d+}")
    public ProblemDetailDto getProblem(
            @PathParam("id") Long id,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        return problemService.getProblemDetail(id, user);
    }

    @POST
    @Path("/{id: \\d+}/run")
    public RunResultDto runSampleTests(
            @PathParam("id") Long problemId,
            @Valid @NotNull CodeExecutionRequest body,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        return submissionService.runVisibleSamples(problemId, body, user);
    }

    @POST
    @Path("/{id: \\d+}/submissions")
    @RolesAllowed("STUDENT")
    public Response createSubmission(
            @PathParam("id") Long problemId,
            @Valid @NotNull CodeExecutionRequest body,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        SubmissionCreateResponseDto created = submissionService.submit(problemId, body, user);
        return Response.status(Response.Status.ACCEPTED)
                .entity(created)
                .build();
    }

    @POST
    @Path("/{id: \\d+}/signals")
    @RolesAllowed("STUDENT")
    public AttemptSignalDto recordSignals(
            @PathParam("id") Long problemId,
            AttemptSignalRequest body,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        return integrityService.recordSignal(problemId, body, user);
    }

    @GET
    @Path("/{id: \\d+}/signals/me")
    @RolesAllowed("STUDENT")
    public AttemptSignalDto getMySignals(
            @PathParam("id") Long problemId,
            @Context HttpServletRequest request
    ) {
        User user = currentUserService.requireUser(request);
        return integrityService.getMySignal(problemId, user);
    }
}
