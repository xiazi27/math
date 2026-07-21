"""
Celery 异步任务（PDF 导出、AI 阅卷、批量索引等）
"""
from celery import Celery
from app.config import settings

celery_app = Celery(
    "ilearn",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Shanghai",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=600,          # 单任务最长 10 分钟
)
