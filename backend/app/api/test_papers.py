"""
试卷路由 — /api/v1/test-papers
"""
from fastapi import APIRouter, Depends
from app.schemas import TestPaperCreate, TestPaperItemCreate, GradeRequest
from app.middleware.auth import get_current_user, require_role

router = APIRouter(prefix="/api/v1/test-papers", tags=["test-papers"])


@router.get("/")
def list_papers(page: int = 1, size: int = 20, course_id: str = ""):
    """试卷列表"""
    pass


@router.post("/")
def create_paper(body: TestPaperCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """创建试卷"""
    pass


@router.get("/{paper_id}")
def get_paper(paper_id: str):
    """试卷详情（含习题列表+分值）"""
    pass


@router.put("/{paper_id}")
def update_paper(paper_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """编辑试卷"""
    pass


@router.delete("/{paper_id}")
def delete_paper(paper_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """删除试卷"""
    pass


@router.post("/{paper_id}/items")
def add_item(paper_id: str, body: TestPaperItemCreate, user: dict = Depends(require_role("teacher", "admin"))):
    """添加习题到试卷"""
    pass


@router.delete("/{paper_id}/items/{item_id}")
def remove_item(paper_id: str, item_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """移除试卷中的习题"""
    pass


@router.post("/{paper_id}/start")
def start_exam(paper_id: str, user: dict = Depends(get_current_user)):
    """开始作答"""
    pass


@router.post("/{paper_id}/submit")
def submit_exam(paper_id: str, user: dict = Depends(get_current_user)):
    """交卷"""
    pass


@router.get("/{paper_id}/submissions")
def list_submissions(paper_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """查看所有提交"""
    pass


@router.get("/{paper_id}/submissions/{sub_id}")
def get_submission(paper_id: str, sub_id: str):
    """提交详情"""
    pass


@router.post("/{paper_id}/submissions/{sub_id}/grade")
def manual_grade(paper_id: str, sub_id: str, body: GradeRequest, user: dict = Depends(require_role("teacher", "admin"))):
    """人工阅卷"""
    pass


@router.post("/{paper_id}/submissions/{sub_id}/ai-grade")
def ai_grade(paper_id: str, sub_id: str, user: dict = Depends(require_role("teacher", "admin"))):
    """AI 阅卷"""
    pass


@router.get("/{paper_id}/export/pdf")
def export_pdf(paper_id: str):
    """导出试卷 PDF"""
    pass


@router.get("/{paper_id}/submissions/export/csv")
def export_csv(paper_id: str):
    """批量导出成绩 CSV"""
    pass
