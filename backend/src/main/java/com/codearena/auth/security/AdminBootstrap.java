package com.codearena.auth.security;

import com.codearena.auth.config.AuthConfig;
import com.codearena.auth.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.inject.Inject;

import java.util.logging.Logger;

/**
 * Bootstraps an initial ADMIN account at startup only when no ADMIN exists
 * and all three CODEARENA_ADMIN_* environment variables are provided.
 */
@Singleton
@Startup
public class AdminBootstrap {

    private static final Logger LOG = Logger.getLogger(AdminBootstrap.class.getName());

    @Inject
    private AuthConfig authConfig;

    @Inject
    private UserRepository userRepository;

    @Inject
    private PasswordHasher passwordHasher;

    @PostConstruct
    public void init() {
        String username = authConfig.getBootstrapAdminUsername();
        String email = authConfig.getBootstrapAdminEmail();
        String password = authConfig.getBootstrapAdminPassword();

        if (username == null || email == null || password == null) {
            LOG.info("admin bootstrap skipped");
            return;
        }

        if (userRepository.countAdmins() > 0) {
            LOG.info("admin bootstrap skipped");
            return;
        }

        var validated = InputValidator.validateRegistration(username, email, password);
        String hash = passwordHasher.hash(validated.password().toCharArray());
        userRepository.createUser(validated.username(), validated.email(), hash, "ADMIN");
        LOG.info("admin created");
    }
}
