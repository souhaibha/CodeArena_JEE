package com.codearena.service;

import com.codearena.judge.DockerJudgeService;
import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.JudgeService;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.judge.Verdict;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.Comparator;
import java.util.List;
import java.util.logging.Logger;

/**
 * CDI bridge to the standalone com.codearena.judge.JudgeService module.
 * Uses DockerJudgeService by default, supports LocalProcessJudgeService
 * (CODEARENA_JUDGE_MODE=local) for managed cloud containers without docker.sock,
 * and FakeJudge mode (CODEARENA_JUDGE_MODE=fake) for lightweight testing.
 */
@ApplicationScoped
public class BackendJudgeGateway implements JudgeService {

    private static final Logger LOG = Logger.getLogger(BackendJudgeGateway.class.getName());

    private final DockerJudgeService dockerJudgeService = new DockerJudgeService();
    private final LocalProcessJudgeService localJudgeService = new LocalProcessJudgeService();

    @Override
    public JudgeResult judge(JudgeRequest request) {
        String mode = System.getenv().getOrDefault(
                "CODEARENA_JUDGE_MODE",
                System.getProperty("codearena.judge.mode", "docker")
        );
        if ("fake".equalsIgnoreCase(mode)) {
            LOG.info("Executing submission with FakeJudge mode (always AC)");
            return runFake(request);
        }
        if ("local".equalsIgnoreCase(mode)) {
            return localJudgeService.judge(request);
        }
        return dockerJudgeService.judge(request);
    }

    private JudgeResult runFake(JudgeRequest request) {
        List<TestOutcome> outcomes = request.tests().stream()
                .sorted(Comparator.comparingInt(TestCaseData::position))
                .map(tc -> new TestOutcome(tc.id(), Verdict.AC, 12, tc.expectedOutput()))
                .toList();
        return new JudgeResult(
                Verdict.AC,
                outcomes.size(),
                outcomes.size(),
                outcomes.isEmpty() ? 0 : 12,
                "",
                outcomes
        );
    }
}
