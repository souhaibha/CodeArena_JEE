package com.codearena.startup;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StartupBeanTest {

    @Test
    void demoSeedingIsDisabledWhenFlagIsMissing() {
        assertFalse(StartupBean.isDemoSeedingEnabled(null));
    }

    @Test
    void demoSeedingRequiresTrueFlag() {
        assertTrue(StartupBean.isDemoSeedingEnabled("true"));
        assertTrue(StartupBean.isDemoSeedingEnabled("TRUE"));
        assertFalse(StartupBean.isDemoSeedingEnabled("false"));
        assertFalse(StartupBean.isDemoSeedingEnabled("yes"));
    }
}
