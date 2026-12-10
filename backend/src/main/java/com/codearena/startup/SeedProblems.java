package com.codearena.startup;

import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.TagRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@ApplicationScoped
public class SeedProblems {

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private TagRepository tagRepository;

    @Transactional
    public int seedIfEmpty(User teacher) {
        if (problemRepository.countAll() > 0) {
            return 0;
        }

        List<SeedSpec> specs = List.of(
                new SeedSpec(
                        "Somme de deux entiers",
                        "two-sum-stdin",
                        Difficulty.EASY,
                        2000,
                        256,
                        List.of("Chapitre 1 : Entrées-Sorties", "Bases"),
                        """
                        ### Énoncé
                        Lire deux entiers relatifs `a` et `b` séparés par un espace sur l'entrée standard, puis afficher leur somme `a + b`.

                        ### Format d'entrée
                        Une seule ligne contenant deux entiers `a` et `b` (`-10^9 <= a, b <= 10^9`).

                        ### Format de sortie
                        Un seul entier correspondant à `a + b`.
                        """,
                        List.of(
                                new TestCase(1, "3 5\n", "8", true),
                                new TestCase(2, "-10 4\n", "-6", true),
                                new TestCase(3, "0 0\n", "0", false),
                                new TestCase(4, "1000000 2000000\n", "3000000", false)
                        )
                ),
                new SeedSpec(
                        "Parité et signe d'un nombre",
                        "parity-and-sign",
                        Difficulty.EASY,
                        2000,
                        256,
                        List.of("Chapitre 1 : Entrées-Sorties", "Conditions"),
                        """
                        ### Énoncé
                        Lire un entier `n` sur l'entrée standard et classifier sa parité et son signe :
                        - Si `n == 0`, afficher exactement `ZERO`.
                        - Sinon, afficher `EVEN` (pair) ou `ODD` (impair), suivi d'un espace, puis `POSITIVE` (`n > 0`) ou `NEGATIVE` (`n < 0`).

                        ### Format d'entrée
                        Une ligne contenant un entier `n` (`-10^6 <= n <= 10^6`).

                        ### Format de sortie
                        Une chaîne parmi `ZERO`, `EVEN POSITIVE`, `EVEN NEGATIVE`, `ODD POSITIVE`, `ODD NEGATIVE`.
                        """,
                        List.of(
                                new TestCase(1, "4\n", "EVEN POSITIVE", true),
                                new TestCase(2, "-7\n", "ODD NEGATIVE", true),
                                new TestCase(3, "0\n", "ZERO", false),
                                new TestCase(4, "-12\n", "EVEN NEGATIVE", false)
                        )
                ),
                new SeedSpec(
                        "Factorielle d'un entier",
                        "factorial-n",
                        Difficulty.EASY,
                        2000,
                        256,
                        List.of("Chapitre 2 : Boucles & Récursivité", "Mathématiques"),
                        """
                        ### Énoncé
                        Calculer la factorielle `n!` d'un entier naturel `n` (`0! = 1`, et `n! = 1 * 2 * ... * n`).
                        Attention : pour `n = 20`, le résultat dépasse la capacité d'un `int` 32 bits en Java (utilisez `long`).

                        ### Format d'entrée
                        Un entier `n` (`0 <= n <= 20`).

                        ### Format de sortie
                        Un entier représentant `n!`.
                        """,
                        List.of(
                                new TestCase(1, "5\n", "120", true),
                                new TestCase(2, "0\n", "1", true),
                                new TestCase(3, "1\n", "1", false),
                                new TestCase(4, "20\n", "2432902008176640000", false)
                        )
                ),
                new SeedSpec(
                        "Compter les voyelles",
                        "count-vowels",
                        Difficulty.EASY,
                        2000,
                        256,
                        List.of("Chapitre 3 : Tableaux & Chaînes", "Chaînes"),
                        """
                        ### Énoncé
                        Lire une ligne de texte et afficher le nombre de voyelles latines non accentuées (`a`, `e`, `i`, `o`, `u`), sans distinction entre majuscules et minuscules.

                        ### Format d'entrée
                        Une ligne de texte de longueur comprise entre 1 et 1000 caractères.

                        ### Format de sortie
                        Un seul entier : le nombre de voyelles.
                        """,
                        List.of(
                                new TestCase(1, "CodeArena\n", "5", true),
                                new TestCase(2, "rythm\n", "0", true),
                                new TestCase(3, "AEIOUaeiou\n", "10", false),
                                new TestCase(4, "Jakarta EE 10\n", "5", false)
                        )
                ),
                new SeedSpec(
                        "Maximum et second maximum",
                        "second-largest",
                        Difficulty.EASY,
                        2000,
                        256,
                        List.of("Chapitre 3 : Tableaux & Chaînes", "Tableaux"),
                        """
                        ### Énoncé
                        On vous donne un tableau de `n` entiers (`n >= 2`). En un seul parcours, déterminez les deux plus grands éléments (dans l'ordre décroissant : si la valeur maximale apparaît deux fois, les deux valeurs affichées sont égales).

                        ### Format d'entrée
                        - Ligne 1 : un entier `n` (`2 <= n <= 10^5`).
                        - Ligne 2 : `n` entiers séparés par des espaces.

                        ### Format de sortie
                        Deux entiers séparés par un espace : `max1 max2`.
                        """,
                        List.of(
                                new TestCase(1, "5\n10 4 25 8 19\n", "25 19", true),
                                new TestCase(2, "3\n7 7 2\n", "7 7", true),
                                new TestCase(3, "2\n-5 -12\n", "-5 -12", false),
                                new TestCase(4, "4\n100 1 50 99\n", "100 99", false)
                        )
                ),
                new SeedSpec(
                        "Palindrome alphanumérique",
                        "valid-palindrome",
                        Difficulty.MEDIUM,
                        2000,
                        256,
                        List.of("Chapitre 3 : Tableaux & Chaînes", "Deux Pointeurs"),
                        """
                        ### Énoncé
                        Une phrase est un palindrome nettoyé si, après avoir converti toutes les lettres en minuscules et supprimé tous les caractères non alphanumériques, elle se lit de la même façon de gauche à droite et de droite à gauche.

                        ### Format d'entrée
                        Une ligne de texte (1 à 2000 caractères).

                        ### Format de sortie
                        Afficher `YES` si la chaîne est un palindrome nettoyé, `NO` sinon.
                        """,
                        List.of(
                                new TestCase(1, "Kayak\n", "YES", true),
                                new TestCase(2, "CodeArena\n", "NO", true),
                                new TestCase(3, "A man, a plan, a canal: Panama\n", "YES", false),
                                new TestCase(4, "123421\n", "NO", false)
                        )
                ),
                new SeedSpec(
                        "Parenthèses équilibrées",
                        "balanced-brackets",
                        Difficulty.MEDIUM,
                        2000,
                        256,
                        List.of("Chapitre 4 : Piles & Files", "Structures de données"),
                        """
                        ### Énoncé
                        Étant donnée une chaîne composée uniquement des caractères `(`, `)`, `[`, `]`, `{` et `}`, vérifiez à l'aide d'une pile si le parenthésage est valide.

                        ### Format d'entrée
                        Une ligne contenant une séquence de parenthèses/crochets/accolades (longueur 1 à 10000).

                        ### Format de sortie
                        Afficher `VALID` si l'expression est bien parenthésée, `INVALID` sinon.
                        """,
                        List.of(
                                new TestCase(1, "([{}])\n", "VALID", true),
                                new TestCase(2, "([)]\n", "INVALID", true),
                                new TestCase(3, "(((\n", "INVALID", false),
                                new TestCase(4, "{[]}()[]\n", "VALID", false)
                        )
                ),
                new SeedSpec(
                        "Recherche dichotomique",
                        "binary-search-index",
                        Difficulty.MEDIUM,
                        2000,
                        256,
                        List.of("Chapitre 5 : Tri & Recherche", "Diviser pour régner"),
                        """
                        ### Énoncé
                        Étant donné un tableau trié par ordre strictement croissant de `n` entiers et une valeur cible `target`, retournez l'indice (base 0) de `target` en complexité `O(log n)`, ou `-1` si elle est absente.

                        ### Format d'entrée
                        - Ligne 1 : deux entiers `n` et `target`.
                        - Ligne 2 : `n` entiers triés par ordre strictement croissant.

                        ### Format de sortie
                        L'indice `0`-indexé de `target`, ou `-1`.
                        """,
                        List.of(
                                new TestCase(1, "5 9\n1 3 5 9 12\n", "3", true),
                                new TestCase(2, "4 7\n2 4 6 8\n", "-1", true),
                                new TestCase(3, "1 42\n42\n", "0", false),
                                new TestCase(4, "6 -3\n-10 -3 0 4 8 15\n", "1", false)
                        )
                ),
                new SeedSpec(
                        "Sous-tableau de somme maximale (Kadane)",
                        "maximum-subarray-sum",
                        Difficulty.MEDIUM,
                        2000,
                        256,
                        List.of("Chapitre 5 : Tri & Recherche", "Programmation Dynamique"),
                        """
                        ### Énoncé
                        Trouver la somme maximale d'un sous-tableau contigu **non vide** parmi un tableau de `n` entiers relatifs (algorithme de Kadane en `O(n)`).

                        ### Format d'entrée
                        - Ligne 1 : un entier `n` (`1 <= n <= 10^5`).
                        - Ligne 2 : `n` entiers relatifs séparés par des espaces.

                        ### Format de sortie
                        Un entier : la somme maximale d'une tranche contiguë non vide.
                        """,
                        List.of(
                                new TestCase(1, "9\n-2 1 -3 4 -1 2 1 -5 4\n", "6", true),
                                new TestCase(2, "3\n-5 -2 -9\n", "-2", true),
                                new TestCase(3, "5\n1 2 3 4 5\n", "15", false),
                                new TestCase(4, "6\n5 -4 6 -3 4 -1\n", "8", false)
                        )
                ),
                new SeedSpec(
                        "Fusion d'intervalles",
                        "merge-intervals",
                        Difficulty.MEDIUM,
                        2500,
                        256,
                        List.of("Chapitre 5 : Tri & Recherche", "Intervalles"),
                        """
                        ### Énoncé
                        On donne `n` intervalles fermés `[debut, fin]`. Fusionnez tous les intervalles qui se chevauchent ou se touchent (`fin_1 >= debut_2`), puis affichez les intervalles résultants triés par `debut` croissant.

                        ### Format d'entrée
                        - Ligne 1 : un entier `n` (`1 <= n <= 10^4`).
                        - `n` lignes suivantes : deux entiers `debut fin` (`debut <= fin`).

                        ### Format de sortie
                        Un intervalle fusionné `debut fin` par ligne, triés par ordre croissant.
                        """,
                        List.of(
                                new TestCase(1, "4\n1 3\n2 6\n8 10\n15 18\n", "1 6\n8 10\n15 18", true),
                                new TestCase(2, "2\n1 4\n4 5\n", "1 5", true),
                                new TestCase(3, "3\n5 8\n1 2\n2 4\n", "1 4\n5 8", false),
                                new TestCase(4, "3\n1 10\n2 3\n4 8\n", "1 10", false)
                        )
                ),
                new SeedSpec(
                        "Escalier à 1, 2 ou 3 marches",
                        "climbing-stairs-dp",
                        Difficulty.HARD,
                        2000,
                        256,
                        List.of("Chapitre 6 : Programmation Dynamique", "Mathématiques"),
                        """
                        ### Énoncé
                        Pour monter un escalier de `n` marches, vous pouvez franchir `1`, `2` ou `3` marches à chaque pas. De combien de façons distinctes pouvez-vous atteindre exactement la marche `n` ?
                        Utilisez un type 64 bits (`long`) pour éviter tout dépassement.

                        ### Format d'entrée
                        Un entier `n` (`1 <= n <= 50`).

                        ### Format de sortie
                        Le nombre total de façons distinctes d'atteindre le sommet.
                        """,
                        List.of(
                                new TestCase(1, "3\n", "4", true),
                                new TestCase(2, "4\n", "7", true),
                                new TestCase(3, "1\n", "1", false),
                                new TestCase(4, "15\n", "5768", false)
                        )
                ),
                new SeedSpec(
                        "Plus court chemin en largeur (BFS)",
                        "shortest-path-bfs",
                        Difficulty.HARD,
                        3000,
                        256,
                        List.of("Chapitre 7 : Graphes", "BFS"),
                        """
                        ### Énoncé
                        Dans un graphe non orienté et non pondéré à `n` sommets numérotés de `1` à `n` et `m` arêtes, calculez le nombre minimal d'arêtes pour aller du sommet `s` au sommet `t` (ou `-1` s'il n'existe aucun chemin).

                        ### Format d'entrée
                        - Ligne 1 : quatre entiers `n m s t`.
                        - `m` lignes suivantes : deux entiers `u v` décrivant une arête non orientée.

                        ### Format de sortie
                        Un entier : la distance minimale entre `s` et `t`, ou `-1`.
                        """,
                        List.of(
                                new TestCase(1, "4 4 1 4\n1 2\n2 3\n3 4\n1 3\n", "2", true),
                                new TestCase(2, "4 2 1 4\n1 2\n3 4\n", "-1", true),
                                new TestCase(3, "5 0 2 2\n", "0", false),
                                new TestCase(4, "6 6 1 6\n1 2\n2 3\n3 6\n1 4\n4 5\n5 6\n", "3", false)
                        )
                )
        );

        LocalDateTime now = LocalDateTime.now();
        for (SeedSpec spec : specs) {
            Problem problem = new Problem();
            problem.setTitle(spec.title());
            problem.setSlug(spec.slug());
            problem.setStatement(spec.statement().strip());
            problem.setDifficulty(spec.difficulty());
            problem.setPoints(spec.difficulty().getDefaultPoints());
            problem.setStatus(ProblemStatus.PUBLISHED);
            problem.setTimeLimitMs(spec.timeLimitMs());
            problem.setMemoryLimitMb(spec.memoryLimitMb());
            problem.setAuthor(teacher);
            problem.setCreatedAt(now);
            problem.setPublishedAt(now);

            Set<Tag> tags = new LinkedHashSet<>();
            for (String tagName : spec.tags()) {
                tags.add(tagRepository.findOrCreate(tagName));
            }
            problem.setTags(tags);

            for (TestCase tc : spec.tests()) {
                problem.addTestCase(tc);
            }
            problemRepository.save(problem);
        }
        return specs.size();
    }

    private record SeedSpec(
            String title,
            String slug,
            Difficulty difficulty,
            int timeLimitMs,
            int memoryLimitMb,
            List<String> tags,
            String statement,
            List<TestCase> tests
    ) {
    }
}
