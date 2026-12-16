package com.codearena.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class ClassProblemId implements Serializable {
    @Column(name = "class_id", nullable = false)
    private Long classId;
    @Column(name = "problem_id", nullable = false)
    private Long problemId;

    public ClassProblemId() { }
    public ClassProblemId(Long classId, Long problemId) { this.classId = classId; this.problemId = problemId; }
    public Long getClassId() { return classId; }
    public Long getProblemId() { return problemId; }
    public void setClassId(Long classId) { this.classId = classId; }
    public void setProblemId(Long problemId) { this.problemId = problemId; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ClassProblemId that)) return false;
        return Objects.equals(classId, that.classId) && Objects.equals(problemId, that.problemId);
    }
    @Override public int hashCode() { return Objects.hash(classId, problemId); }
}
