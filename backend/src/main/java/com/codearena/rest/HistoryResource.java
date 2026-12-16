package com.codearena.rest;

import com.codearena.dto.PageResponseDto;
import com.codearena.dto.SubmissionHistoryItemDto;
import com.codearena.model.User;
import com.codearena.service.CurrentUserService;
import com.codearena.service.HistoryService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/me/submissions")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class HistoryResource {

    @Inject
    private HistoryService historyService;

    @Inject
    private CurrentUserService currentUserService;

    @GET
    @RolesAllowed("STUDENT")
    public PageResponseDto<SubmissionHistoryItemDto> listMySubmissions(
            @QueryParam("problemId") Long problemId,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("15") int size,
            @Context HttpServletRequest request
    ) {
        User currentUser = currentUserService.requireUser(request);
        return historyService.getUserHistory(currentUser, problemId, page, size);
    }
}
