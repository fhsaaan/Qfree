import os
from celery import Celery

redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
broker_url = os.getenv("CELERY_BROKER_URL", redis_url)
result_backend = os.getenv("CELERY_RESULT_BACKEND", redis_url)

celery_app = Celery(
    "qfree_worker",
    broker=broker_url,
    backend=result_backend,
)

celery_app.conf.task_routes = {
    "app.worker.tasks.simulate_circuit": "main-queue",
}
