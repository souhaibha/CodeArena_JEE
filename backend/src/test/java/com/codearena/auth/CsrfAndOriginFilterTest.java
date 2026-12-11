package com.codearena.auth;

import com.codearena.auth.config.AuthConfig;
import com.codearena.auth.filter.CsrfAndOriginFilter;
import com.codearena.auth.security.CsrfTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.RuntimeDelegate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class CsrfAndOriginFilterTest {

    @BeforeEach
    void installMockRuntimeDelegate() {
        RuntimeDelegate delegate = mock(RuntimeDelegate.class);
        when(delegate.createResponseBuilder()).thenAnswer(inv -> {
            Response.ResponseBuilder builder = mock(Response.ResponseBuilder.class);
            final int[] statusHolder = {200};
            when(builder.status(anyInt())).thenAnswer(s -> {
                statusHolder[0] = s.getArgument(0);
                return builder;
            });
            when(builder.type(any(MediaType.class))).thenReturn(builder);
            when(builder.entity(any())).thenReturn(builder);
            when(builder.build()).thenAnswer(b -> {
                Response r = mock(Response.class);
                when(r.getStatus()).thenReturn(statusHolder[0]);
                return r;
            });
            return builder;
        });
        RuntimeDelegate.setInstance(delegate);
    }

    @AfterEach
    void resetRuntimeDelegate() {
        RuntimeDelegate.setInstance(null);
    }

    @Test
    void rejectsMissingAndWrongTokensAndAllowsValidAndGet() {
        AuthConfig config = new AuthConfig();
        CsrfTokenService csrfService = new CsrfTokenService(config);

        HttpSession session = mock(HttpSession.class);
        HttpServletRequest req = mock(HttpServletRequest.class);
        HttpServletResponse resp = mock(HttpServletResponse.class);
        when(req.getSession(true)).thenReturn(session);
        when(req.getSession(false)).thenReturn(session);

        final String[] stored = new String[1];
        doAnswer(inv -> {
            stored[0] = inv.getArgument(1);
            return null;
        }).when(session).setAttribute(eq(CsrfTokenService.SESSION_CSRF_ATTR), anyString());
        when(session.getAttribute(CsrfTokenService.SESSION_CSRF_ATTR)).thenAnswer(inv -> stored[0]);

        String token = csrfService.ensureToken(req, resp);
        CsrfAndOriginFilter filter = new CsrfAndOriginFilter(csrfService, config, req);

        // 1. GET request is exempt
        ContainerRequestContext getCtx = mock(ContainerRequestContext.class);
        when(getCtx.getMethod()).thenReturn("GET");
        filter.filter(getCtx);
        verify(getCtx, never()).abortWith(any());

        // 2. POST without token -> 403
        ContainerRequestContext missingCtx = mock(ContainerRequestContext.class);
        when(missingCtx.getMethod()).thenReturn("POST");
        filter.filter(missingCtx);
        ArgumentCaptor<Response> captor = ArgumentCaptor.forClass(Response.class);
        verify(missingCtx).abortWith(captor.capture());
        assertEquals(403, captor.getValue().getStatus());

        // 3. POST with wrong token -> 403
        ContainerRequestContext wrongCtx = mock(ContainerRequestContext.class);
        when(wrongCtx.getMethod()).thenReturn("POST");
        when(wrongCtx.getHeaderString(CsrfTokenService.HEADER_NAME)).thenReturn("wrong-token");
        filter.filter(wrongCtx);
        verify(wrongCtx).abortWith(captor.capture());
        assertEquals(403, captor.getValue().getStatus());

        // 4. POST with valid token -> allowed
        ContainerRequestContext okCtx = mock(ContainerRequestContext.class);
        when(okCtx.getMethod()).thenReturn("POST");
        when(okCtx.getHeaderString(CsrfTokenService.HEADER_NAME)).thenReturn(token);
        filter.filter(okCtx);
        verify(okCtx, never()).abortWith(any());

        // 5. Mismatched Origin -> 403
        ContainerRequestContext badOriginCtx = mock(ContainerRequestContext.class);
        UriInfo uriInfo = mock(UriInfo.class);
        when(uriInfo.getBaseUri()).thenReturn(URI.create("http://localhost:8080/api/"));
        when(badOriginCtx.getUriInfo()).thenReturn(uriInfo);
        when(badOriginCtx.getHeaderString("Origin")).thenReturn("https://evil.example");
        when(badOriginCtx.getMethod()).thenReturn("POST");
        when(badOriginCtx.getHeaderString(CsrfTokenService.HEADER_NAME)).thenReturn(token);
        filter.filter(badOriginCtx);
        verify(badOriginCtx).abortWith(captor.capture());
        assertEquals(403, captor.getValue().getStatus());
    }
}
