from typing import Literal

from pydantic import BaseModel, Field, field_validator

DayOption = Literal[
    "mon",
    "tue",
    "wed",
    "thu",
    "fri",
    "sat",
    "sun",
    "weekdays",
    "weekends",
]
TimeSlotOption = Literal["morning", "afternoon", "evening", "flexible"]

_VALID_DAYS = {"mon", "tue", "wed", "thu", "fri", "sat", "sun", "weekdays", "weekends"}
_VALID_SLOTS = {"morning", "afternoon", "evening", "flexible"}


class AvailabilityPreference(BaseModel):
    """Structured, privacy-respecting optional availability window."""

    days: list[DayOption] = Field(
        default_factory=list,
        max_length=9,
        description="Preferred days (mon..sun, weekdays, weekends)",
    )
    time_slots: list[TimeSlotOption] = Field(
        default_factory=list,
        max_length=4,
        description="Preferred time slots (morning, afternoon, evening, flexible)",
    )

    @field_validator("days", mode="before")
    @classmethod
    def normalize_days(cls, value: list[str] | None) -> list[str]:
        if value is None:
            return []
        seen: list[str] = []
        for item in value:
            cleaned = str(item).strip().lower()
            if cleaned not in _VALID_DAYS:
                raise ValueError(f"Invalid availability day '{item}'")
            if cleaned not in seen:
                seen.append(cleaned)
        return seen

    @field_validator("time_slots", mode="before")
    @classmethod
    def normalize_slots(cls, value: list[str] | None) -> list[str]:
        if value is None:
            return []
        seen: list[str] = []
        for item in value:
            cleaned = str(item).strip().lower()
            if cleaned not in _VALID_SLOTS:
                raise ValueError(f"Invalid availability time slot '{item}'")
            if cleaned not in seen:
                seen.append(cleaned)
        return seen
