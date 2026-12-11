package com.codearena.rest;

import com.codearena.dto.TagDto;
import com.codearena.service.ProblemService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;

import java.util.List;

@Path("/tags")
@Produces(MediaType.APPLICATION_JSON)
@RequestScoped
@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})
public class TagResource {

    @Inject
    private ProblemService problemService;

    @GET
    public List<TagDto> listTags() {
        return problemService.listTags();
    }
}
