package com.codearena.repository;

import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.LocalDateTime;
import java.util.List;

@Stateless
@SuppressWarnings("unchecked")
public class DashboardRepository {
    @PersistenceContext(unitName = "codearenaPU") private EntityManager em;

    public Object[] teacherStats(Long teacherId, LocalDateTime since) {
        return (Object[]) em.createNativeQuery("""
            SELECT
              (SELECT COUNT(*) FROM classes c WHERE c.teacher_id = :teacherId),
              (SELECT COUNT(DISTINCT cm.student_id) FROM classes c JOIN class_members cm ON cm.class_id=c.id WHERE c.teacher_id=:teacherId),
              (SELECT COUNT(*) FROM problems p WHERE p.author_id=:teacherId AND p.status='DRAFT'),
              (SELECT COUNT(*) FROM problems p WHERE p.author_id=:teacherId AND p.status='PENDING'),
              (SELECT COUNT(*) FROM problems p WHERE p.author_id=:teacherId AND p.status='PUBLISHED'),
              (SELECT COUNT(*) FROM problems p WHERE p.author_id=:teacherId AND p.status='CHANGES_REQUESTED'),
              (SELECT COUNT(DISTINCT s.id) FROM submissions s
                JOIN class_problems cp ON cp.problem_id=s.problem_id
                JOIN classes c ON c.id=cp.class_id AND c.teacher_id=:teacherId
                JOIN class_members cm ON cm.class_id=c.id AND cm.student_id=s.user_id
                WHERE s.created_at>=:since),
              (SELECT CASE WHEN COUNT(DISTINCT s.id)=0 THEN NULL ELSE
                100.0*COUNT(DISTINCT CASE WHEN s.verdict='AC' THEN s.id END)/COUNT(DISTINCT s.id) END
                FROM submissions s JOIN class_problems cp ON cp.problem_id=s.problem_id
                JOIN classes c ON c.id=cp.class_id AND c.teacher_id=:teacherId
                JOIN class_members cm ON cm.class_id=c.id AND cm.student_id=s.user_id
                WHERE s.created_at>=:since)
            """).setParameter("teacherId", teacherId).setParameter("since", since).getSingleResult();
    }

    public List<Object[]> teacherClasses(Long teacherId, LocalDateTime since) {
        return em.createNativeQuery("""
            WITH member_scores AS (
              SELECT cm.class_id, u.id AS student_id, u.username,
                COALESCE(SUM(CASE WHEN upp.status='SOLVED' THEN p.points ELSE 0 END),0) AS points,
                MAX(CASE WHEN upp.status='SOLVED' THEN upp.solved_at END) AS last_solved
              FROM class_members cm JOIN users u ON u.id=cm.student_id
              LEFT JOIN class_problems cp ON cp.class_id=cm.class_id
              LEFT JOIN problems p ON p.id=cp.problem_id
              LEFT JOIN user_problem_progress upp ON upp.user_id=u.id AND upp.problem_id=p.id AND upp.status='SOLVED'
              WHERE u.role='STUDENT' AND u.active=TRUE
              GROUP BY cm.class_id,u.id,u.username
            ), top_students AS (
              SELECT class_id,username,ROW_NUMBER() OVER(PARTITION BY class_id ORDER BY points DESC,last_solved ASC NULLS LAST,LOWER(username),student_id) AS rn
              FROM member_scores
            )
            SELECT c.id,c.name,su.name,COUNT(DISTINCT cm.student_id),COUNT(DISTINCT cp.problem_id),
              COUNT(DISTINCT sub.id),
              CASE WHEN COUNT(DISTINCT sub.id)=0 THEN NULL ELSE 100.0*COUNT(DISTINCT CASE WHEN sub.verdict='AC' THEN sub.id END)/COUNT(DISTINCT sub.id) END,
              (SELECT ts.username FROM top_students ts WHERE ts.class_id=c.id AND ts.rn=1)
            FROM classes c JOIN subjects su ON su.id=c.subject_id
            LEFT JOIN class_members cm ON cm.class_id=c.id
            LEFT JOIN class_problems cp ON cp.class_id=c.id
            LEFT JOIN submissions sub ON sub.problem_id=cp.problem_id AND sub.user_id=cm.student_id AND sub.created_at>=:since
            WHERE c.teacher_id=:teacherId
            GROUP BY c.id,c.name,su.name,c.created_at ORDER BY c.archived,c.created_at DESC,c.id DESC
            """).setParameter("teacherId", teacherId).setParameter("since", since).getResultList();
    }

    public List<Object[]> teacherChangedProblems(Long teacherId) {
        return em.createNativeQuery("SELECT id,title,review_comment FROM problems WHERE author_id=:id AND status='CHANGES_REQUESTED' ORDER BY reviewed_at DESC NULLS LAST,id DESC")
                .setParameter("id", teacherId).getResultList();
    }

    public List<Object[]> teacherUnassignedPublished(Long teacherId) {
        return em.createNativeQuery("SELECT p.id,p.title,p.review_comment FROM problems p WHERE p.author_id=:id AND p.status='PUBLISHED' AND NOT EXISTS(SELECT 1 FROM class_problems cp WHERE cp.problem_id=p.id) ORDER BY p.published_at DESC NULLS LAST,p.id DESC")
                .setParameter("id", teacherId).getResultList();
    }

    public List<Object[]> teacherEmptyClasses(Long teacherId) {
        return em.createNativeQuery("SELECT c.id,c.name FROM classes c WHERE c.teacher_id=:id AND NOT EXISTS(SELECT 1 FROM class_members cm WHERE cm.class_id=c.id) ORDER BY c.name,c.id")
                .setParameter("id", teacherId).getResultList();
    }

    public List<Object[]> teacherLowestAcceptance(Long teacherId) {
        return em.createNativeQuery("""
            SELECT p.id,p.title,COUNT(DISTINCT s.id),
              100.0*COUNT(DISTINCT CASE WHEN s.verdict='AC' THEN s.id END)/COUNT(DISTINCT s.id)
            FROM problems p JOIN class_problems cp ON cp.problem_id=p.id
            JOIN classes c ON c.id=cp.class_id AND c.teacher_id=:id
            JOIN submissions s ON s.problem_id=p.id
            WHERE p.author_id=:id AND p.status='PUBLISHED'
            GROUP BY p.id,p.title HAVING COUNT(DISTINCT s.id)>=5
            ORDER BY 100.0*COUNT(DISTINCT CASE WHEN s.verdict='AC' THEN s.id END)/COUNT(DISTINCT s.id),p.title,p.id LIMIT 10
            """).setParameter("id", teacherId).getResultList();
    }

    public List<Object[]> teacherRecentSubmissions(Long teacherId) {
        return em.createNativeQuery("""
            SELECT u.username,p.title,l.code,s.verdict,s.passed_count,s.total_count,s.created_at
            FROM submissions s JOIN users u ON u.id=s.user_id JOIN problems p ON p.id=s.problem_id
            JOIN languages l ON l.id=s.language_id JOIN class_problems cp ON cp.problem_id=s.problem_id
            JOIN classes c ON c.id=cp.class_id AND c.teacher_id=:id
            JOIN class_members cm ON cm.class_id=c.id AND cm.student_id=s.user_id
            GROUP BY s.id,u.username,p.title,l.code,s.created_at,s.passed_count,s.total_count,s.verdict ORDER BY s.created_at DESC,s.id DESC LIMIT 10
            """).setParameter("id", teacherId).getResultList();
    }

    public Object[] adminStats(LocalDateTime since) {
        return (Object[]) em.createNativeQuery("""
            SELECT
              (SELECT COUNT(*) FROM problems WHERE status='PENDING'),
              (SELECT MIN(COALESCE(submitted_at,created_at)) FROM problems WHERE status='PENDING'),
              (SELECT COUNT(*) FROM users),
              (SELECT COUNT(*) FROM users WHERE active=FALSE),
              (SELECT COUNT(*) FROM classes WHERE archived=FALSE),
              (SELECT COUNT(*) FROM classes WHERE archived=TRUE),
              (SELECT COUNT(*) FROM submissions WHERE created_at>=:since)
            """).setParameter("since", since).getSingleResult();
    }

    public List<Object[]> adminUsersByRole() {
        return em.createNativeQuery("SELECT role,COUNT(*),COUNT(*) FILTER(WHERE active=FALSE) FROM users GROUP BY role ORDER BY role").getResultList();
    }
    public List<Object[]> adminVerdicts(LocalDateTime since) {
        return em.createNativeQuery("SELECT COALESCE(verdict,'PENDING'),COUNT(*) FROM submissions WHERE created_at>=:since GROUP BY COALESCE(verdict,'PENDING') ORDER BY 1")
                .setParameter("since", since).getResultList();
    }
    public List<Object[]> adminClassesNeedingAttention() {
        return em.createNativeQuery("""
            SELECT c.id,c.name,u.username,
              NOT EXISTS(SELECT 1 FROM class_members cm WHERE cm.class_id=c.id),
              NOT EXISTS(SELECT 1 FROM class_problems cp WHERE cp.class_id=c.id),
              NOT u.active
            FROM classes c JOIN users u ON u.id=c.teacher_id
            WHERE c.archived=FALSE AND (
              NOT EXISTS(SELECT 1 FROM class_members cm WHERE cm.class_id=c.id) OR
              NOT EXISTS(SELECT 1 FROM class_problems cp WHERE cp.class_id=c.id) OR NOT u.active)
            ORDER BY c.name,c.id
            """).getResultList();
    }
    public List<Object[]> adminNewestRegistrations() {
        return em.createNativeQuery("SELECT id,username,email,role,active,created_at FROM users ORDER BY created_at DESC,id DESC LIMIT 5").getResultList();
    }

    public List<Object[]> studentClassProgress(Long studentId) {
        return em.createNativeQuery("""
            WITH scores AS (
              SELECT cm.class_id,cm.student_id,u.username,
                COALESCE(SUM(CASE WHEN upp.status='SOLVED' THEN p.points ELSE 0 END),0) AS points,
                COUNT(DISTINCT CASE WHEN upp.status='SOLVED' THEN cp.problem_id END) AS solved,
                COUNT(DISTINCT cp.problem_id) AS assigned,
                MAX(CASE WHEN upp.status='SOLVED' THEN upp.solved_at END) AS last_solved
              FROM class_members cm JOIN users u ON u.id=cm.student_id
              LEFT JOIN class_problems cp ON cp.class_id=cm.class_id
              LEFT JOIN problems p ON p.id=cp.problem_id
              LEFT JOIN user_problem_progress upp ON upp.user_id=cm.student_id AND upp.problem_id=cp.problem_id AND upp.status='SOLVED'
              WHERE u.role='STUDENT' AND u.active=TRUE
              GROUP BY cm.class_id,cm.student_id,u.username
            ), ranks AS (
              SELECT *,RANK() OVER(PARTITION BY class_id ORDER BY points DESC,last_solved ASC NULLS LAST) AS class_rank
              FROM scores
            )
            SELECT c.id,c.name,su.name,r.class_rank,r.points,r.solved,r.assigned
            FROM ranks r JOIN classes c ON c.id=r.class_id JOIN subjects su ON su.id=c.subject_id
            WHERE r.student_id=:studentId ORDER BY c.name,c.id
            """).setParameter("studentId", studentId).getResultList();
    }
    public List<Object[]> studentNextProblems(Long studentId) {
        return em.createNativeQuery("""
            SELECT class_id,problem_id,title,slug FROM (
              SELECT cm.class_id,p.id AS problem_id,p.title,p.slug,
                ROW_NUMBER() OVER(PARTITION BY cm.class_id ORDER BY LOWER(p.title),p.id) AS rn
              FROM class_members cm JOIN class_problems cp ON cp.class_id=cm.class_id
              JOIN problems p ON p.id=cp.problem_id AND p.status='PUBLISHED'
              LEFT JOIN user_problem_progress upp ON upp.user_id=cm.student_id AND upp.problem_id=p.id AND upp.status='SOLVED'
              WHERE cm.student_id=:studentId AND upp.user_id IS NULL
            ) candidates WHERE rn=1
            """).setParameter("studentId", studentId).getResultList();
    }
    public List<Object[]> studentRecentSubmissions(Long studentId) {
        return em.createNativeQuery("""
            SELECT s.id,p.id,p.title,l.code,s.verdict,s.passed_count,s.total_count,s.created_at
            FROM submissions s JOIN problems p ON p.id=s.problem_id JOIN languages l ON l.id=s.language_id
            WHERE s.user_id=:studentId AND EXISTS(
              SELECT 1 FROM class_members cm JOIN class_problems cp ON cp.class_id=cm.class_id
              WHERE cm.student_id=:studentId AND cp.problem_id=s.problem_id)
            ORDER BY s.created_at DESC,s.id DESC LIMIT 5
            """).setParameter("studentId", studentId).getResultList();
    }
}
