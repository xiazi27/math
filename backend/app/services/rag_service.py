"""
RAG Pipeline — 检索增强生成

流程:
1. 查询预处理（语言检测 + 术语提取）
2. 多源并行检索 (ChromaDB: course_sections + student_notes)
3. 后处理去重 + 上下文截断
4. 组装 Prompt
5. 调用 LLM + 解析响应
"""
from typing import Optional


def search_chromadb(query: str, collection: str, top_k: int = 5, threshold: float = 0.6) -> list[dict]:
    """
    ChromaDB 语义检索（占位）
    返回: [{source_id, source_type, title, chapter, content, similarity}, ...]
    """
    # TODO: 集成 sentence-transformers + ChromaDB client
    return []


def build_context(search_results: list[dict], max_tokens: int = 3000) -> str:
    """组装上下文块"""
    # TODO: 排序、去重、合并相邻段、截断
    return ""


def build_math_tutor_prompt(question: str, context: str, lang: str = "zh") -> tuple[str, str]:
    """构造 System + User Prompt"""
    system = (
        "你是数学答疑助手。基于以下讲义和学生笔记回答问题。"
        "如果上下文不足，诚实说明。涉及数学公式时，用 $$...$$ 包裹。"
    )
    user = f"上下文:\n{context}\n\n问题: {question}"
    return system, user


def query_llm(system: str, user: str) -> tuple[str, list[dict]]:
    """
    调用 LLM API（占位）
    返回: (answer_text, sources_list)
    """
    # TODO: openai / anthropic SDK 调用
    return "这是一个占位的AI回答。请配置 LLM_API_KEY。", []


def run_rag_pipeline(
    question: str,
    use_notes: bool = True,
    use_docs: bool = True,
    user_id: Optional[str] = None,
    lang: str = "zh",
) -> dict:
    """
    完整的 RAG 流水线入口
    返回: {"answer": str, "sources": [...], "feedback_id": str}
    """
    results = []
    if use_docs:
        results += search_chromadb(question, "course_sections", top_k=5, threshold=0.6)
    if use_notes and user_id:
        results += search_chromadb(question, "student_notes", top_k=3, threshold=0.5)

    context = build_context(results)
    system, user = build_math_tutor_prompt(question, context, lang)
    answer, sources = query_llm(system, user)

    return {
        "answer": answer,
        "sources": sources,
        "feedback_id": None,
    }
