package com.codearena.auth.config;

import jakarta.inject.Inject;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.SessionCookieConfig;
import jakarta.servlet.SessionTrackingMode;
import jakarta.servlet.annotation.WebListener;

import java.util.Set;

/**
 * Configures session cookie flags at deployment startup so the Secure flag
 * can be toggled via CODEARENA_COOKIE_SECURE without rebuilding the WAR.
 */
@WebListener
public class SessionCookieConfigListener implements ServletContextListener {

    @Inject
    private AuthConfig authConfig;

    @Override
    public void contextInitialized(ServletContextEvent sce) {
        var ctx = sce.getServletContext();
        ctx.setSessionTrackingModes(Set.of(SessionTrackingMode.COOKIE));
        ctx.setSessionTimeout(30);

        SessionCookieConfig cookieConfig = ctx.getSessionCookieConfig();
        cookieConfig.setHttpOnly(true);
        cookieConfig.setSecure(authConfig != null && authConfig.isCookieSecure());
        cookieConfig.setPath("/");
    }
}
