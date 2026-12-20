package com.codearena.auth.repository;

import com.codearena.auth.model.ActivityDayDto;
import com.codearena.auth.model.AdminUserDto;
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
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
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
                SELECT id, username, email, password_hash, role, active, avatar_url, bio, preferred_language
                FROM users
                WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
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
                SELECT id, username, email, password_hash, role, active, avatar_url, bio, preferred_language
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

    public boolean existsByUsernameExcludingId(String username, long excludeUserId) {
        String sql = "SELECT 1 FROM users WHERE username = ? AND id <> ? LIMIT 1";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            ps.setLong(2, excludeUserId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while checking username availability");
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
                RETURNING id, username, email, password_hash, role, active, avatar_url, bio, preferred_language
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

    public long countAllUsers() {
        return countUsers("SELECT COUNT(*) FROM users");
    }

    public long countBannedUsers() {
        return countUsers("SELECT COUNT(*) FROM users WHERE active = FALSE");
    }

    public List<AdminUserDto> listAllUsers() {
        String sql = """
                SELECT u.id, u.username, u.email, u.role, u.active, u.created_at,
                       COUNT(s.id) AS submissions_count
                FROM users u
                LEFT JOIN submissions s ON s.user_id = u.id
                GROUP BY u.id
                ORDER BY u.id ASC
                """;
        List<AdminUserDto> result = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Timestamp ts = rs.getTimestamp("created_at");
                String createdAt = ts != null ? ts.toInstant().toString() : null;
                result.add(new AdminUserDto(
                        rs.getLong("id"),
                        rs.getString("username"),
                        rs.getString("email"),
                        rs.getString("role"),
                        rs.getBoolean("active"),
                        rs.getLong("submissions_count"),
                        createdAt
                ));
            }
            return result;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while listing users");
        }
    }

    public boolean updateRole(long id, String role) {
        String sql = "UPDATE users SET role = ? WHERE id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, role);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while updating user role");
        }
    }

    public boolean setActive(long id, boolean active) {
        String sql = "UPDATE users SET active = ? WHERE id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setBoolean(1, active);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while updating user status");
        }
    }

    public AuthUser updateProfile(long id, String username, String bio, String avatarUrl, String preferredLanguage) {
        String sql = """
                UPDATE users
                SET username = ?, bio = ?, avatar_url = ?, preferred_language = ?
                WHERE id = ?
                RETURNING id, username, email, password_hash, role, active, avatar_url, bio, preferred_language
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            ps.setString(2, bio);
            ps.setString(3, avatarUrl);
            ps.setString(4, preferredLanguage);
            ps.setLong(5, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapUser(rs);
                }
                throw new AuthException(404, "User not found");
            }
        } catch (SQLException e) {
            if ("23505".equals(e.getSQLState())) {
                throw new AuthException(409, "Username is already taken");
            }
            throw new AuthException(500, "Database error while updating profile");
        }
    }

    public boolean updatePasswordHash(long id, String passwordHash) {
        String sql = "UPDATE users SET password_hash = ? WHERE id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, passwordHash);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while updating password");
        }
    }

    public List<ActivityDayDto> listDailySubmissionActivity(long userId, int lookbackDays) {
        String sql = """
                SELECT TO_CHAR(created_at::date, 'YYYY-MM-DD') AS day,
                       COUNT(*)::int AS total_count,
                       COUNT(*) FILTER (WHERE verdict = 'AC')::int AS accepted_count
                FROM submissions
                WHERE user_id = ?
                  AND created_at >= (CURRENT_DATE - (? * INTERVAL '1 day'))
                GROUP BY created_at::date
                ORDER BY created_at::date ASC
                """;
        List<ActivityDayDto> days = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setInt(2, lookbackDays);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    days.add(new ActivityDayDto(
                            rs.getString("day"),
                            rs.getInt("total_count"),
                            rs.getInt("accepted_count")
                    ));
                }
            }
            return days;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while loading activity graph");
        }
    }

    public List<ActivityDayDto> listDailyTeacherActivity(long userId, int lookbackDays) {
        String sql = """
                SELECT TO_CHAR(day, 'YYYY-MM-DD') AS day,
                       SUM(total_count)::int AS total_count,
                       SUM(accepted_count)::int AS accepted_count
                FROM (
                    SELECT created_at::date AS day,
                           COUNT(*)::int AS total_count,
                           COUNT(*) FILTER (WHERE status = 'PUBLISHED')::int AS accepted_count
                    FROM problems
                    WHERE author_id = ?
                      AND created_at >= (CURRENT_DATE - (? * INTERVAL '1 day'))
                    GROUP BY created_at::date
                    UNION ALL
                    SELECT created_at::date AS day,
                           COUNT(*)::int AS total_count,
                           COUNT(*) FILTER (WHERE verdict = 'AC')::int AS accepted_count
                    FROM submissions
                    WHERE user_id = ?
                      AND created_at >= (CURRENT_DATE - (? * INTERVAL '1 day'))
                    GROUP BY created_at::date
                ) combined
                GROUP BY day
                ORDER BY day ASC
                """;
        List<ActivityDayDto> days = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setInt(2, lookbackDays);
            ps.setLong(3, userId);
            ps.setInt(4, lookbackDays);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    days.add(new ActivityDayDto(
                            rs.getString("day"),
                            rs.getInt("total_count"),
                            rs.getInt("accepted_count")
                    ));
                }
            }
            return days;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while loading teacher activity graph");
        }
    }

    private static AuthUser mapUser(ResultSet rs) throws SQLException {
        String preferredLang = rs.getString("preferred_language");
        return new AuthUser(
                rs.getLong("id"),
                rs.getString("username"),
                rs.getString("email"),
                rs.getString("password_hash"),
                rs.getString("role"),
                rs.getBoolean("active"),
                rs.getString("avatar_url"),
                rs.getString("bio"),
                (preferredLang == null || preferredLang.isBlank()) ? "java" : preferredLang
        );
    }

    private long countUsers(String sql) {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getLong(1) : 0L;
        } catch (SQLException e) {
            throw new AuthException(500, "Database error while counting users");
        }
    }
}
