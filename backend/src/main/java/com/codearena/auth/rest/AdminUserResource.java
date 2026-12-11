package com.codearena.auth.rest;

import com.codearena.auth.model.AdminUserDto;
import com.codearena.auth.model.AuthException;
import com.codearena.auth.model.RoleUpdateRequest;
import com.codearena.auth.repository.UserRepository;
import com.codearena.auth.security.SessionAuthMechanism;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.Set;

@Path("/admin/users")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class AdminUserResource {

    private static final Set<String> ALLOWED_ROLES = Set.of("STUDENT", "TEACHER", "ADMIN");

    @Inject
    private UserRepository userRepository;

    @GET
    public List<AdminUserDto> listUsers() {
        return userRepository.listAllUsers();
    }

    @PATCH
    @Path("/{id}/role")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response changeRole(
            @PathParam("id") long id,
            RoleUpdateRequest body,
            @Context HttpServletRequest request
    ) {
        if (body == null || body.role() == null || !ALLOWED_ROLES.contains(body.role().trim().toUpperCase())) {
            throw new AuthException(400, "Invalid role");
        }
        String nextRole = body.role().trim().toUpperCase();
        Long currentUserId = currentUserId(request);
        if (currentUserId != null && currentUserId == id && !"ADMIN".equals(nextRole)) {
            throw new AuthException(400, "Cannot remove your own ADMIN role");
        }
        if (!userRepository.updateRole(id, nextRole)) {
            throw new AuthException(404, "User not found");
        }
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/ban")
    public Response banUser(@PathParam("id") long id, @Context HttpServletRequest request) {
        Long currentUserId = currentUserId(request);
        if (currentUserId != null && currentUserId == id) {
            throw new AuthException(400, "Cannot ban your own account");
        }
        if (!userRepository.setActive(id, false)) {
            throw new AuthException(404, "User not found");
        }
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/unban")
    public Response unbanUser(@PathParam("id") long id) {
        if (!userRepository.setActive(id, true)) {
            throw new AuthException(404, "User not found");
        }
        return Response.noContent().build();
    }

    private static Long currentUserId(HttpServletRequest request) {
        HttpSession session = request != null ? request.getSession(false) : null;
        if (session != null && session.getAttribute(SessionAuthMechanism.SESSION_USER_ID) instanceof Long uid) {
            return uid;
        }
        return null;
    }
}
