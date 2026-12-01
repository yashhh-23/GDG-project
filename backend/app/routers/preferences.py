from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from app.core.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.preferences import PreferencesOut, PreferencesUpdate

router = APIRouter(prefix="/api/preferences", tags=["Preferences"])

DEFAULT_PREFS = {
    "theme": "light",
    "compact_mode": False,
    "default_task_priority": "medium",
    "daily_digest_enabled": True,
}


@router.get("", response_model=PreferencesOut)
async def get_preferences(current_user: dict = Depends(get_current_user)):
    db = get_db()
    doc = await db.preferences.find_one({"owner_id": current_user["id"]})
    if not doc:
        doc = {
            **DEFAULT_PREFS,
            "owner_id": current_user["id"],
            "updated_at": datetime.now(timezone.utc),
        }
        await db.preferences.insert_one(doc)
    return PreferencesOut(
        theme=doc.get("theme", "light"),
        compact_mode=doc.get("compact_mode", False),
        default_task_priority=doc.get("default_task_priority", "medium"),
        daily_digest_enabled=doc.get("daily_digest_enabled", True),
    )


@router.patch("", response_model=PreferencesOut)
async def update_preferences(
    payload: PreferencesUpdate,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    updates["updated_at"] = datetime.now(timezone.utc)

    doc = await db.preferences.find_one_and_update(
        {"owner_id": current_user["id"]},
        {"$set": updates, "$setOnInsert": {"owner_id": current_user["id"]}},
        upsert=True,
        return_document=True,
    )
    return PreferencesOut(
        theme=doc.get("theme", "light"),
        compact_mode=doc.get("compact_mode", False),
        default_task_priority=doc.get("default_task_priority", "medium"),
        daily_digest_enabled=doc.get("daily_digest_enabled", True),
    )
