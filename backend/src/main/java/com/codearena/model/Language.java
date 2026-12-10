package com.codearena.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.io.Serializable;

@Entity
@Table(name = "languages")
public class Language implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 40)
    private String name;

    @Column(name = "docker_image", nullable = false, length = 100)
    private String dockerImage;

    @Column(name = "file_name", nullable = false, length = 40)
    private String fileName;

    @Column(name = "compile_cmd", length = 255)
    private String compileCmd;

    @Column(name = "run_cmd", nullable = false, length = 255)
    private String runCmd;

    @Column(nullable = false)
    private boolean enabled = true;

    public Language() {
    }

    public Language(String code, String name, String dockerImage, String fileName, String compileCmd, String runCmd, boolean enabled) {
        this.code = code;
        this.name = name;
        this.dockerImage = dockerImage;
        this.fileName = fileName;
        this.compileCmd = compileCmd;
        this.runCmd = runCmd;
        this.enabled = enabled;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDockerImage() {
        return dockerImage;
    }

    public void setDockerImage(String dockerImage) {
        this.dockerImage = dockerImage;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getCompileCmd() {
        return compileCmd;
    }

    public void setCompileCmd(String compileCmd) {
        this.compileCmd = compileCmd;
    }

    public String getRunCmd() {
        return runCmd;
    }

    public void setRunCmd(String runCmd) {
        this.runCmd = runCmd;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
}
