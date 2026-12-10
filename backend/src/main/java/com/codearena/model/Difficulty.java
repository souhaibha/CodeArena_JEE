package com.codearena.model;

public enum Difficulty {
    EASY((short) 1),
    MEDIUM((short) 2),
    HARD((short) 3);

    private final short defaultPoints;

    Difficulty(short defaultPoints) {
        this.defaultPoints = defaultPoints;
    }

    public short getDefaultPoints() {
        return defaultPoints;
    }
}
