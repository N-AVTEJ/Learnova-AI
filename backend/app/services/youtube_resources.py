from logging import getLogger
from threading import Lock
from time import monotonic
from urllib.parse import quote

import httpx

from app.core.config import get_settings
from app.models.resources import ConceptResource

logger = getLogger(__name__)

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
CACHE_TTL_SECONDS = 24 * 60 * 60

CHANNEL_PREFERENCES: dict[str, tuple[str, ...]] = {
    "python-fundamentals": ("Corey Schafer", "freeCodeCamp.org", "Programming with Mosh"),
    "dsa-foundations": ("Abdul Bari", "NeetCode", "CS Dojo"),
    "web-development": ("Traversy Media", "The Net Ninja", "Web Dev Simplified"),
    "sql-databases": ("freeCodeCamp.org", "Programming with Mosh", "Socratica"),
    "oop-concepts": ("freeCodeCamp.org", "Telusko", "Programming with Mosh"),
    "git-version-control": ("The Net Ninja", "Programming with Mosh", "freeCodeCamp.org"),
    "python-fastapi": ("freeCodeCamp.org", "Programming with Mosh", "Corey Schafer"),
}

_resource_cache: dict[str, tuple[float, list[ConceptResource]]] = {}
_cache_lock = Lock()


def _cache_resources(concept_id: str, resources: list[ConceptResource]) -> list[ConceptResource]:
    with _cache_lock:
        _resource_cache[concept_id] = (monotonic() + CACHE_TTL_SECONDS, resources)
    return resources


def _get_cached_resources(concept_id: str) -> list[ConceptResource] | None:
    with _cache_lock:
        cached = _resource_cache.get(concept_id)
        if cached is None:
            return None
        expires_at, resources = cached
        if expires_at <= monotonic():
            del _resource_cache[concept_id]
            return None
        return resources


def _parse_resources(payload: object, course_slug: str) -> list[ConceptResource]:
    if not isinstance(payload, dict):
        return []
    items = payload.get("items")
    if not isinstance(items, list):
        return []

    preferences = CHANNEL_PREFERENCES.get(course_slug, ())
    preferred_order = {name.casefold(): index for index, name in enumerate(preferences)}
    resources: list[tuple[int, ConceptResource]] = []

    for index, item in enumerate(items):
        if not isinstance(item, dict):
            continue
        video = item.get("id")
        snippet = item.get("snippet")
        if not isinstance(video, dict) or not isinstance(snippet, dict):
            continue
        video_id = video.get("videoId")
        title = snippet.get("title")
        channel_title = snippet.get("channelTitle")
        if not all(isinstance(value, str) and value.strip() for value in (video_id, title, channel_title)):
            continue

        thumbnails = snippet.get("thumbnails")
        thumbnail_url = None
        if isinstance(thumbnails, dict):
            for size in ("medium", "high", "default"):
                image = thumbnails.get(size)
                if isinstance(image, dict) and isinstance(image.get("url"), str):
                    thumbnail_url = image["url"]
                    break

        resource = ConceptResource(
            video_id=video_id,
            title=title,
            thumbnail_url=thumbnail_url,
            channel_title=channel_title,
            url=f"https://www.youtube.com/watch?v={quote(video_id, safe='')}",
        )
        rank = preferred_order.get(channel_title.casefold(), len(preferred_order))
        resources.append((rank * 10_000 + index, resource))

    resources.sort(key=lambda result: result[0])
    return [resource for _, resource in resources[:4]]


async def fetch_concept_resources(
    concept_id: str,
    course_title: str,
    course_slug: str,
    concept_title: str,
) -> list[ConceptResource]:
    cached = _get_cached_resources(concept_id)
    if cached is not None:
        return cached

    api_key = get_settings().youtube_api_key.strip()
    if not api_key or api_key == "your-youtube-data-api-v3-key":
        return _cache_resources(concept_id, [])

    params = {
        "key": api_key,
        "part": "snippet",
        "q": f"{course_title} {concept_title} tutorial",
        "type": "video",
        "order": "relevance",
        "maxResults": 4,
        "safeSearch": "strict",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(YOUTUBE_SEARCH_URL, params=params)
    except httpx.HTTPError as exc:
        logger.warning(
            "YouTube resource search failed for concept %s (%s)",
            concept_id,
            type(exc).__name__,
        )
        return _cache_resources(concept_id, [])

    if response.status_code >= 400:
        logger.warning(
            "YouTube resource search returned status %s for concept %s",
            response.status_code,
            concept_id,
        )
        return _cache_resources(concept_id, [])

    try:
        payload = response.json()
    except ValueError as exc:
        logger.warning(
            "YouTube returned invalid JSON for concept %s (%s)",
            concept_id,
            type(exc).__name__,
        )
        return _cache_resources(concept_id, [])

    return _cache_resources(concept_id, _parse_resources(payload, course_slug))
