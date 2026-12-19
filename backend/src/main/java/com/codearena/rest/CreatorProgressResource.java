package com.codearena.rest;

import com.codearena.dto.TeacherProgressResponse;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.PostMvpRepository;
import com.codearena.service.CurrentUserService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/creator/progress")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"TEACHER", "ADMIN"})
public class CreatorProgressResource {

    @Inject
    private CurrentUserService currentUserService;

    @Inject
    private PostMvpRepository postMvpRepository;

    @GET
    @RolesAllowed({"TEACHER", "ADMIN"})
    public TeacherProgressResponse getChapterProgress(
            @QueryParam("classId") Long classId,
            @QueryParam("chapter") String chapter,
            @Context HttpServletRequest request
    ) {
        User actor = currentUserService.requireRole(request, Role.TEACHER, Role.ADMIN);
        return postMvpRepository.loadTeacherProgress(
                actor.getId(),
                actor.getRole() == Role.ADMIN,
                classId,
                chapter
        );
    }
}
