from fastapi import APIRouter, Response, status
from app.models.health import HealthResponse
from app.services.db import check_database_connection

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(response: Response) -> HealthResponse:
    connected, error = check_database_connection()
    if not connected:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthResponse(
            status="degraded",
            database="disconnected",
            detail=error,
        )

    return HealthResponse(
        status="ok",
        database="connected",
    )
