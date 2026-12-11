import json
import logging
import re
from typing import List, Dict, Any, Optional, Tuple
import numpy as np

from ..config import settings
from ..models.schemas import RoleBenchmark, SkillMatch, GapAnalysisResult

logger = logging.getLogger(__name__)

# Lightweight semantic synonym groups used when PyTorch/SentenceTransformers is disabled
# (e.g. on 512 MB RAM containers such as Render Free tier)
_SEMANTIC_ALIAS_GROUPS = [
    {"postgresql", "postgres", "sql", "relational database", "databases", "sqlite", "mysql"},
    {"fastapi", "flask", "django", "rest apis", "rest api", "restful", "http"},
    {"unit testing", "pytest", "jest", "testing", "qa", "test"},
    {"state management", "provider", "riverpod", "bloc", "redux", "mobx"},
    {"excel", "pivot tables", "spreadsheets", "data cleaning"},
    {"data visualization", "matplotlib", "seaborn", "tableau", "power bi", "charts"},
    {"docker", "containers", "containerization", "kubernetes"},
    {"git", "github", "gitlab", "version control"},
    {"javascript", "typescript", "es6", "js", "ts"},
    {"html5", "css3", "html", "css", "tailwind css"},
    {"firebase", "firestore", "nosql", "mongodb"},
]


def _char_ngrams(text: str, n: int = 3) -> set[str]:
    cleaned = re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()
    padded = f" {cleaned} "
    if len(padded) < n:
        return {padded}
    return {padded[i : i + n] for i in range(len(padded) - n + 1)}


def _lightweight_similarity(skill_a: str, skill_b: str) -> float:
    """Low-RAM lexical + char-ngram + alias semantic similarity fallback (<2 MB RAM)."""
    a = skill_a.lower().strip()
    b = skill_b.lower().strip()
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0

    tokens_a = {t for t in re.split(r"[^a-z0-9+#]+", a) if t}
    tokens_b = {t for t in re.split(r"[^a-z0-9+#]+", b) if t}
    if tokens_a and tokens_b:
        if tokens_a <= tokens_b or tokens_b <= tokens_a:
            return 0.85
        token_jaccard = len(tokens_a & tokens_b) / len(tokens_a | tokens_b)
    else:
        token_jaccard = 0.0

    for group in _SEMANTIC_ALIAS_GROUPS:
        if (a in group or tokens_a & group) and (b in group or tokens_b & group):
            return max(0.75, token_jaccard)

    grams_a = _char_ngrams(a)
    grams_b = _char_ngrams(b)
    ngram_sim = len(grams_a & grams_b) / max(1, len(grams_a | grams_b))
    return max(token_jaccard, ngram_sim)


class GapEngine:
    """Computes semantic curriculum and skill gaps using vector embeddings or lightweight fallback."""

    _model: Optional[Any] = None
    _model_unavailable: bool = False
    _roles_cache: Optional[Dict[str, RoleBenchmark]] = None

    @classmethod
    def get_model(cls) -> Optional[Any]:
        """Lazy loads sentence-transformers only if enabled and available."""
        if not settings.USE_LOCAL_EMBEDDINGS or cls._model_unavailable:
            return None

        if cls._model is None:
            try:
                from sentence_transformers import SentenceTransformer

                logger.info(
                    f"Loading SentenceTransformer embedding model: {settings.EMBEDDING_MODEL_NAME}"
                )
                cls._model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME, device="cpu")
            except Exception as exc:
                logger.warning(
                    f"SentenceTransformer unavailable ({exc}); using lightweight similarity engine."
                )
                cls._model_unavailable = True
                return None
        return cls._model

    @classmethod
    def load_benchmarks(cls) -> Dict[str, RoleBenchmark]:
        """Loads and caches role benchmark specifications from role_benchmarks.json."""
        if cls._roles_cache is None:
            if not settings.BENCHMARKS_FILE.exists():
                raise FileNotFoundError(f"Role benchmarks file not found: {settings.BENCHMARKS_FILE}")

            with open(settings.BENCHMARKS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)

            roles_map = {}
            for role_data in data.get("roles", []):
                role_obj = RoleBenchmark(**role_data)
                roles_map[role_obj.id] = role_obj
            cls._roles_cache = roles_map
        return cls._roles_cache

    @classmethod
    def get_role_by_id(cls, role_id: str) -> Optional[RoleBenchmark]:
        """Fetch role benchmark definition by its unique identifier."""
        roles = cls.load_benchmarks()
        return roles.get(role_id)

    @classmethod
    def get_all_roles(cls) -> List[RoleBenchmark]:
        """Return all available industry role benchmark profiles."""
        roles = cls.load_benchmarks()
        return list(roles.values())

    @classmethod
    def compute_cosine_similarity(cls, vec_a: np.ndarray, vec_b: np.ndarray) -> float:
        """Compute cosine similarity between two 1D vector embeddings."""
        norm_a = np.linalg.norm(vec_a)
        norm_b = np.linalg.norm(vec_b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return float(np.dot(vec_a, vec_b) / (norm_a * norm_b))

    @classmethod
    def analyze_gap(
        cls,
        role_id: str,
        student_skills: List[str],
        threshold: Optional[float] = None
    ) -> GapAnalysisResult:
        """
        Calculates match score and delineates covered vs missing skills.

        Uses dense cosine similarity via SentenceTransformer when enabled, and falls back
        to lightweight lexical/ngram/alias similarity on low-memory deployments.
        """
        effective_threshold = threshold if threshold is not None else settings.SIMILARITY_THRESHOLD
        role = cls.get_role_by_id(role_id)
        if not role:
            raise ValueError(f"Role ID '{role_id}' not found in benchmark repository.")

        benchmark_skills = role.skills
        if not benchmark_skills:
            return GapAnalysisResult(
                role_id=role.id,
                role_title=role.title,
                match_percentage=100.0,
                covered_count=0,
                missing_count=0,
                total_count=0,
                covered_skills=[],
                missing_skills=[],
                benchmark_skills=[],
                summary_message="No benchmark skills configured for this role."
            )

        cleaned_student_skills = [s.strip() for s in student_skills if s and s.strip()]
        student_skills_lower_map = {s.lower(): s for s in cleaned_student_skills}

        student_embeddings = None
        model = None
        if cleaned_student_skills:
            model = cls.get_model()
            if model is not None:
                student_embeddings = model.encode(cleaned_student_skills, normalize_embeddings=True)

        covered_matches: List[SkillMatch] = []
        missing_matches: List[SkillMatch] = []
        all_matches: List[SkillMatch] = []

        for b_skill in benchmark_skills:
            b_name = b_skill.name
            b_lower = b_name.lower()

            best_sim = 0.0
            matched_with: Optional[str] = None

            # 1. Exact or slash-variant match check
            if b_lower in student_skills_lower_map:
                best_sim = 1.0
                matched_with = student_skills_lower_map[b_lower]
            else:
                subparts = [p.strip().lower() for p in b_name.replace("(", "/").replace(")", "").split("/") if p.strip()]
                for part in subparts:
                    if part in student_skills_lower_map:
                        best_sim = 1.0
                        matched_with = student_skills_lower_map[part]
                        break

            # 2. Vector embedding similarity or lightweight fallback
            if best_sim < 1.0 and cleaned_student_skills:
                if student_embeddings is not None and len(student_embeddings) > 0 and model is not None:
                    b_emb = model.encode([b_name], normalize_embeddings=True)[0]
                    similarities = np.dot(student_embeddings, b_emb)
                    max_idx = int(np.argmax(similarities))
                    sim_score = float(similarities[max_idx])
                    if sim_score > best_sim:
                        best_sim = max(0.0, min(1.0, sim_score))
                        matched_with = cleaned_student_skills[max_idx]
                else:
                    for student_skill in cleaned_student_skills:
                        sim_score = _lightweight_similarity(b_name, student_skill)
                        if sim_score > best_sim:
                            best_sim = sim_score
                            matched_with = student_skill

            if b_skill.importance == "core" or b_skill.weight >= 0.95:
                priority = "high"
            elif b_skill.weight >= 0.85:
                priority = "medium"
            else:
                priority = "low"

            status = "covered" if best_sim >= effective_threshold else "missing"

            match_obj = SkillMatch(
                skill_name=b_name,
                category=b_skill.category,
                importance=b_skill.importance,
                weight=b_skill.weight,
                similarity=round(best_sim, 3),
                status=status,
                priority=priority,
                matched_with=matched_with if best_sim >= 0.4 else None,
                description=b_skill.description
            )

            all_matches.append(match_obj)
            if status == "covered":
                covered_matches.append(match_obj)
            else:
                missing_matches.append(match_obj)

        total_skills = len(benchmark_skills)
        covered_count = len(covered_matches)
        missing_count = len(missing_matches)
        match_percentage = round((covered_count / total_skills) * 100, 1) if total_skills > 0 else 0.0

        if match_percentage >= 80:
            summary = f"Outstanding alignment! You possess {covered_count} of {total_skills} critical skills ({match_percentage}%). Focus on the few remaining gaps to become job-ready."
        elif match_percentage >= 50:
            summary = f"Strong foundational profile with {match_percentage}% role match. Targeted practice on {missing_count} missing skills will bridge the curriculum gap."
        elif match_percentage >= 20:
            summary = f"Emerging alignment ({match_percentage}%). Recommended high-priority modules will rapidly accelerate your proficiency towards the {role.title} benchmark."
        else:
            summary = f"Early stage alignment ({match_percentage}%). Follow our structured weekly roadmap to systematically master the {role.title} stack from first principles."

        return GapAnalysisResult(
            role_id=role.id,
            role_title=role.title,
            match_percentage=match_percentage,
            covered_count=covered_count,
            missing_count=missing_count,
            total_count=total_skills,
            covered_skills=covered_matches,
            missing_skills=missing_matches,
            benchmark_skills=all_matches,
            summary_message=summary
        )
