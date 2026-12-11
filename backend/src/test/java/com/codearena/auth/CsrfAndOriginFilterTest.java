package com.codearena.auth;

import com.codearena.auth.config.AuthConfig;
import com.codearena.auth.filter.CsrfAndOriginFilter;
import com.codearena.auth.security.CsrfTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class CsrfAndOriginFilterTest {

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
        when(badOriginCtx.getHeaderString("Host")).thenReturn("localhost:8080");
        when(badOriginCtx.getHeaderString("Origin")).thenReturn("https://evil.example");
        when(badOriginCtx.getMethod()).thenReturn("POST");
        when(badOriginCtx.getHeaderString(CsrfTokenService.HEADER_NAME)).thenReturn(token);
        filter.filter(badOriginCtx);
        verify(badOriginCtx).abortWith(captor.capture());
        assertEquals(403, captor.getValue().getStatus());

        // 6. Reverse-proxy same-origin (HTTPS tunnel -> HTTP backend with matching Host) -> allowed
        ContainerRequestContext proxyCtx = mock(ContainerRequestContext.class);
        when(proxyCtx.getHeaderString("Host")).thenReturn("effective-couscous-rw94qg7rvgghx6j6-8088.app.github.dev");
        when(proxyCtx.getHeaderString("Origin")).thenReturn("https://effective-couscous-rw94qg7rvgghx6j6-8088.app.github.dev");
        when(proxyCtx.getMethod()).thenReturn("POST");
        when(proxyCtx.getHeaderString(CsrfTokenService.HEADER_NAME)).thenReturn(token);
        filter.filter(proxyCtx);
        verify(proxyCtx, never()).abortWith(any());
    }
}
