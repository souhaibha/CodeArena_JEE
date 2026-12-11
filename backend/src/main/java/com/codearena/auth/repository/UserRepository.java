package com.codearena.auth.repository;

import com.codearena.auth.model.AuthException;
import com.codearena.auth.model.AuthUser;
import com.codearena.auth.model.UserStatusRole;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

/**
 * Plain JDBC repository for authentication queries against the users table.
 * Isolated behind this class so it can be swapped later without touching auth logic.
 */
@ApplicationScoped
public class UserRepository {

    @Resource(lookup = "java:app/jdbc/CodeArenaDS")
    private DataSource dataSource;

    public UserRepository() {
    }

    public UserRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public Optional<AuthUser> findByUsernameOrEmail(String login) {
        String sql = """
                SELECT id, username, email, password_hash, role, active
                FROM users
                WHERE username = ? OR LOWER(email) = LOWER(?)
                LIMIT 1
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, login);
            ps.setString(2, login);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapUser(rs));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while looking up user");
        }
    }

    public Optional<AuthUser> findById(long id) {
        String sql = """
                SELECT id, username, email, password_hash, role, active
                FROM users
                WHERE id = ?
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapUser(rs));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while loading user");
        }
    }

    /**
     * Indexed primary-key lookup executed on every authenticated request to enforce
     * immediate ban (active=false) and role changes.
     */
    public Optional<UserStatusRole> findStatusAndRoleById(long id) {
        String sql = "SELECT id, username, role, active FROM users WHERE id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(new UserStatusRole(
                            rs.getLong("id"),
                            rs.getString("username"),
                            rs.getString("role"),
                            rs.getBoolean("active")
                    ));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while checking user status");
        }
    }

    public boolean existsByUsername(String username) {
        String sql = "SELECT 1 FROM users WHERE username = ? LIMIT 1";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while checking username");
        }
    }

    public boolean existsByEmail(String email) {
        String sql = "SELECT 1 FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while checking email");
        }
    }

    public AuthUser createUser(String username, String email, String passwordHash, String role) {
        String sql = """
                INSERT INTO users (username, email, password_hash, role, active)
                VALUES (?, ?, ?, ?, TRUE)
                RETURNING id, username, email, password_hash, role, active
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            ps.setString(2, email);
            ps.setString(3, passwordHash);
            ps.setString(4, role);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapUser(rs);
                }
                throw new AuthException(500, "Failed to create user");
            }
        } catch (SQLException e) {
            if ("23505".equals(e.getSQLState())) {
                throw new AuthException(409, "Username or email already exists");
            }
            throw new AuthException(500, "Database error while creating user");
        }
    }

    public long countAdmins() {
        String sql = "SELECT COUNT(*) FROM users WHERE role = 'ADMIN'";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getLong(1) : 0L;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while counting admin users");
        }
    }

    private static AuthUser mapUser(ResultSet rs) throws SQLException {
        return new AuthUser(
                rs.getLong("id"),
                rs.getString("username"),
                rs.getString("email"),
                rs.getString("password_hash"),
                rs.getString("role"),
                rs.getBoolean("active")
        );
    }
}
