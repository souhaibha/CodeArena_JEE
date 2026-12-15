package com.codearena.rest;

import com.codearena.dto.RankingResponseDto;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.RankingService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/ranking")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class RankingResource {

    @Inject
    private RankingService rankingService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    public RankingResponseDto getRanking(@QueryParam("classId") Long classId,
                                         @QueryParam("page") Integer page,
                                         @QueryParam("query") String query,
                                         @Context HttpServletRequest request) {
        User currentUser = currentUserService.requireUser(request);
        return rankingService.getRanking(currentUser, classId, page == null ? 0 : page, query);
    }
}
