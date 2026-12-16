package com.codearena.rest;

import com.codearena.dto.AddMembersRequest;
import com.codearena.dto.ApiErrorDto;
import com.codearena.dto.ClassCreateRequest;
import com.codearena.dto.ClassDto;
import com.codearena.dto.ClassMemberDto;
import com.codearena.dto.ClassProblemDto;
import com.codearena.dto.MemberAddResultDto;
import com.codearena.dto.ClassSubmissionActivityDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ClassUpdateRequest;
import com.codearena.dto.JoinClassRequest;
import com.codearena.model.User;
import com.codearena.service.ClassService;
import com.codearena.service.ClassProblemService;
import com.codearena.service.ClassActivityService;
import com.codearena.service.CurrentUserService;
import com.codearena.service.JoinRateLimiter;
import com.codearena.service.ServiceException;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;

@Path("/classes")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class ClassResource {

    @Inject
    private ClassService classService;

    @Inject
    private ClassProblemService classProblemService;

    @Inject private ClassActivityService classActivityService;

    @Inject
    private CurrentUserService currentUserService;

    @Inject
    private JoinRateLimiter joinRateLimiter;

    @GET
    @RolesAllowed({"TEACHER", "ADMIN"})
    public List<ClassDto> listClasses(@Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return classService.listClasses(currentUser);
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed({"TEACHER", "ADMIN"})
    public Response createClass(ClassCreateRequest body, @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        ClassDto created = classService.create(currentUser, body);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @GET
    @Path("/{id}")
    @RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
    public ClassDto getClass(@PathParam("id") Long id, @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return classService.getClass(currentUser, id);
    }

    @GET
    @Path("/{id}/problems")
    @RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
    public List<ClassProblemDto> listProblems(@PathParam("id") Long id, @Context HttpServletRequest request) {
        return classProblemService.list(currentUserService.requireUser(request), id);
    }

    @PUT
    @Path("/{id}/problems/{problemId}")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public ClassProblemDto assignProblem(@PathParam("id") Long id, @PathParam("problemId") Long problemId,
                                         @Context HttpServletRequest request) {
        return classProblemService.assign(currentUserService.requireUser(request), id, problemId);
    }

    @DELETE
    @Path("/{id}/problems/{problemId}")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public Response unassignProblem(@PathParam("id") Long id, @PathParam("problemId") Long problemId,
                                    @Context HttpServletRequest request) {
        classProblemService.unassign(currentUserService.requireUser(request), id, problemId);
        return Response.noContent().build();
    }

    @GET
    @Path("/{id}/submissions")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public PageResponseDto<ClassSubmissionActivityDto> listActivity(
            @PathParam("id") Long id,
            @QueryParam("problemId") Long problemId,
            @QueryParam("studentId") Long studentId,
            @QueryParam("verdict") String verdict,
            @QueryParam("page") @DefaultValue("0") int page,
            @Context HttpServletRequest request) {
        return classActivityService.list(currentUserService.requireUser(request), id, problemId, studentId, verdict, page);
    }

    @PATCH
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed({"TEACHER", "ADMIN"})
    public ClassDto updateClass(
            @PathParam("id") Long id,
            ClassUpdateRequest body,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return classService.updateClass(currentUser, id, body);
    }

    @GET
    @Path("/{id}/members")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public List<ClassMemberDto> listMembers(@PathParam("id") Long id, @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return classService.listMembers(currentUser, id);
    }

    @POST
    @Path("/{id}/members")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed({"TEACHER", "ADMIN"})
    public List<MemberAddResultDto> addMembers(
            @PathParam("id") Long id,
            AddMembersRequest body,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return classService.addMembers(currentUser, id, body != null ? body.usernames() : null);
    }

    @DELETE
    @Path("/{id}/members/{studentId}")
    @RolesAllowed({"TEACHER", "ADMIN"})
    public Response removeMember(
            @PathParam("id") Long id,
            @PathParam("studentId") Long studentId,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        classService.removeMember(currentUser, id, studentId);
        return Response.noContent().build();
    }

    @POST
    @Path("/join")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("STUDENT")
    public Response joinClass(JoinClassRequest body, @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        String clientIp = extractClientIp(request);
        if (joinRateLimiter.isBlocked(currentUser.getUsername(), clientIp)) {
            return Response.status(429)
                    .entity(ApiErrorDto.of(429, "TOO_MANY_REQUESTS", "Too many join attempts. Please try again later."))
                    .build();
        }
        try {
            ClassDto joined = classService.joinByCode(currentUser, body != null ? body.code() : null);
            joinRateLimiter.reset(currentUser.getUsername(), clientIp);
            return Response.ok(joined).build();
        } catch (ServiceException e) {
            if (e.getStatus() == Response.Status.NOT_FOUND) {
                joinRateLimiter.recordFailure(currentUser.getUsername(), clientIp);
            }
            throw e;
        }
    }

    private static String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma >= 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "";
    }
}
