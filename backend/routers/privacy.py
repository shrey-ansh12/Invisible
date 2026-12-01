from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from core.rate_limit import rate_limit
from dependencies import get_current_user, get_db
from models.checkin import CheckIn
from models.impact import MatchEvent
from models.membership import CommunityMembership
from models.privacy import ConsentAuditLog, PrivacyPreference, UserConsent
from models.profile import Profile
from models.support_request import SupportRequest
from models.user import User
from schemas.privacy import (
    AccountDeleteRequest,
    AccountDeleteResponse,
    AccountDeletionPolicyResponse,
    ConsentAuditEntryResponse,
    ConsentOverviewResponse,
    ConsentUpdateRequest,
    DataExportAccount,
    DataExportCheckIn,
    DataExportMembership,
    DataExportProfile,
    DataExportResponse,
    DataExportSupportRequest,
    PrivacyPreferenceResponse,
    PrivacyPreferenceUpdateRequest,
)

router = APIRouter(
    prefix="/privacy",
    tags=["Privacy & Consent"],
)

CONSENT_CATALOG = {
    "essential_account": {
        "is_required": True,
        "default_granted": True,
        "purpose": (
            "Required for account authentication, security, and core platform operations."
        ),
    },
    "interest_matching": {
        "is_required": False,
        "default_granted": False,
        "purpose": (
            "Optional consent to use your stated interests and preferences for "
            "explainable community recommendations."
        ),
    },
    "aggregated_insights": {
        "is_required": False,
        "default_granted": False,
        "purpose": (
            "Optional consent to include eligible, anonymized category and city counts "
            "in aggregated community demand insights."
        ),
    },
}

DELETION_POLICY = AccountDeletionPolicyResponse(
    confirmation_required="DELETE MY ACCOUNT",
    deleted_immediately=[
        "User profile (display_name, bio, interests, city)",
        "Personal check-ins (mood, interests, connection_need)",
        "Privacy preferences",
    ],
    anonymized_and_retained=[
        "Account credentials and identifiers scrubbed (email, username, and password hash replaced/invalidated)",
        "Support requests anonymized (description redacted, is_anonymous forced to true; non-identifying category/city/status/timestamp retained for aggregated demand accuracy)",
        "Consent audit logs retained as non-identifying compliance records with final withdrawal recorded",
    ],
    protected_community_records=[
        "Active community memberships marked as 'left' with left_at timestamp to preserve community history without personal identifiers",
        "Communities and resources you created remain intact for existing community members",
    ],
    access_revocation=(
        "Your account is immediately deactivated (is_active=False, deleted_at recorded), "
        "credentials are invalidated, and existing JWT tokens are rejected."
    ),
)


def ensure_user_privacy_defaults(
    db: Session, user_id: int
) -> tuple[PrivacyPreference, dict[str, UserConsent]]:
    """Ensure privacy preferences and consent records exist with privacy-protective defaults."""
    created = False
    now = datetime.now(timezone.utc)

    prefs = (
        db.query(PrivacyPreference)
        .filter(PrivacyPreference.user_id == user_id)
        .first()
    )
    if prefs is None:
        prefs = PrivacyPreference(
            user_id=user_id,
            default_checkin_private=True,
            allow_interest_matching=False,
            allow_aggregated_insights=False,
        )
        db.add(prefs)
        created = True

    existing_consents = (
        db.query(UserConsent)
        .filter(UserConsent.user_id == user_id)
        .all()
    )
    consent_map = {c.category: c for c in existing_consents}

    for category, meta in CONSENT_CATALOG.items():
        if category not in consent_map:
            default_granted = meta["default_granted"]
            consent = UserConsent(
                user_id=user_id,
                category=category,
                granted=default_granted,
                purpose=meta["purpose"],
                is_required=meta["is_required"],
                granted_at=now if default_granted else None,
                withdrawn_at=None,
            )
            db.add(consent)
            consent_map[category] = consent
            if default_granted:
                db.add(
                    ConsentAuditLog(
                        user_id=user_id,
                        category=category,
                        action="granted",
                        previous_granted=None,
                        new_granted=True,
                    )
                )
            created = True

    if created:
        db.commit()
        db.refresh(prefs)
        for consent in consent_map.values():
            db.refresh(consent)

    return prefs, consent_map


def _ordered_consents(consent_map: dict[str, UserConsent]) -> list[UserConsent]:
    return [consent_map[cat] for cat in CONSENT_CATALOG if cat in consent_map]


def _apply_consent_change(
    db: Session,
    user_id: int,
    prefs: PrivacyPreference,
    consent_map: dict[str, UserConsent],
    category: str,
    new_granted: bool,
) -> None:
    if category == "essential_account" and new_granted is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Essential account consent is required while the account is active. "
                "Use DELETE /privacy/account to close your account."
            ),
        )

    consent = consent_map[category]
    if consent.granted != new_granted:
        now = datetime.now(timezone.utc)
        previous = consent.granted
        consent.granted = new_granted
        if new_granted:
            consent.granted_at = now
        else:
            consent.withdrawn_at = now

        db.add(
            ConsentAuditLog(
                user_id=user_id,
                category=category,
                action="granted" if new_granted else "withdrawn",
                previous_granted=previous,
                new_granted=new_granted,
            )
        )

    if category == "interest_matching":
        prefs.allow_interest_matching = new_granted
    elif category == "aggregated_insights":
        prefs.allow_aggregated_insights = new_granted


@router.get(
    "/consents",
    response_model=ConsentOverviewResponse,
    summary="View current consent settings",
)
def get_consents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """View current consent status, required vs. optional distinction, and purpose for each category."""
    _, consent_map = ensure_user_privacy_defaults(db, current_user.id)
    return ConsentOverviewResponse(consents=_ordered_consents(consent_map))


@router.put(
    "/consents",
    response_model=ConsentOverviewResponse,
    summary="Grant or withdraw optional consents",
    dependencies=[Depends(rate_limit("write"))],
)
def update_consents(
    payload: ConsentUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update optional consents and record changes in the consent audit log."""
    prefs, consent_map = ensure_user_privacy_defaults(db, current_user.id)

    updates = payload.model_dump(exclude_unset=True)
    for category, new_granted in updates.items():
        if new_granted is not None:
            _apply_consent_change(
                db, current_user.id, prefs, consent_map, category, new_granted
            )

    db.commit()
    for consent in consent_map.values():
        db.refresh(consent)

    return ConsentOverviewResponse(consents=_ordered_consents(consent_map))


@router.get(
    "/consents/history",
    response_model=list[ConsentAuditEntryResponse],
    summary="View consent change audit history",
)
def get_consent_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the authenticated user's consent audit trail."""
    ensure_user_privacy_defaults(db, current_user.id)
    return (
        db.query(ConsentAuditLog)
        .filter(ConsentAuditLog.user_id == current_user.id)
        .order_by(ConsentAuditLog.created_at.desc(), ConsentAuditLog.id.desc())
        .all()
    )


@router.get(
    "/preferences",
    response_model=PrivacyPreferenceResponse,
    summary="Get user privacy preferences",
)
def get_privacy_preferences(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve privacy-protective preferences for check-in visibility, matching, and insights."""
    prefs, _ = ensure_user_privacy_defaults(db, current_user.id)
    return prefs


@router.put(
    "/preferences",
    response_model=PrivacyPreferenceResponse,
    summary="Update user privacy preferences",
    dependencies=[Depends(rate_limit("write"))],
)
def update_privacy_preferences(
    payload: PrivacyPreferenceUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update user privacy preferences and synchronize linked consent records."""
    prefs, consent_map = ensure_user_privacy_defaults(db, current_user.id)

    if payload.default_checkin_private is not None:
        prefs.default_checkin_private = payload.default_checkin_private

    if payload.allow_interest_matching is not None:
        _apply_consent_change(
            db,
            current_user.id,
            prefs,
            consent_map,
            "interest_matching",
            payload.allow_interest_matching,
        )

    if payload.allow_aggregated_insights is not None:
        _apply_consent_change(
            db,
            current_user.id,
            prefs,
            consent_map,
            "aggregated_insights",
            payload.allow_aggregated_insights,
        )

    db.commit()
    db.refresh(prefs)
    return prefs


@router.get(
    "/export",
    response_model=DataExportResponse,
    summary="Export all personal account data",
)
def export_my_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export the authenticated user's profile, check-ins, support requests, memberships, preferences, and consent history."""
    prefs, consent_map = ensure_user_privacy_defaults(db, current_user.id)

    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    check_ins = (
        db.query(CheckIn)
        .filter(CheckIn.user_id == current_user.id)
        .order_by(CheckIn.created_at.desc(), CheckIn.id.desc())
        .all()
    )
    support_requests = (
        db.query(SupportRequest)
        .filter(SupportRequest.user_id == current_user.id)
        .order_by(SupportRequest.created_at.desc(), SupportRequest.id.desc())
        .all()
    )
    memberships = (
        db.query(CommunityMembership)
        .options(joinedload(CommunityMembership.community))
        .filter(CommunityMembership.user_id == current_user.id)
        .order_by(CommunityMembership.joined_at.desc(), CommunityMembership.id.desc())
        .all()
    )
    consent_history = (
        db.query(ConsentAuditLog)
        .filter(ConsentAuditLog.user_id == current_user.id)
        .order_by(ConsentAuditLog.created_at.desc(), ConsentAuditLog.id.desc())
        .all()
    )

    return DataExportResponse(
        exported_at=datetime.now(timezone.utc),
        account=DataExportAccount(
            id=current_user.id,
            email=current_user.email,
            username=current_user.username,
            is_active=current_user.is_active,
            is_admin=current_user.is_admin,
            created_at=current_user.created_at,
        ),
        profile=profile,
        privacy_preferences=prefs,
        consents=_ordered_consents(consent_map),
        consent_history=consent_history,
        check_ins=check_ins,
        support_requests=support_requests,
        memberships=[
            DataExportMembership(
                id=m.id,
                community_id=m.community_id,
                community_name=m.community.name if m.community else None,
                status=m.status,
                joined_at=m.joined_at,
                left_at=m.left_at,
            )
            for m in memberships
        ],
    )


@router.get(
    "/deletion-policy",
    response_model=AccountDeletionPolicyResponse,
    summary="View account deletion and data retention policy",
)
def get_deletion_policy():
    """Explain what data is deleted, anonymized, or retained before executing DELETE /privacy/account."""
    return DELETION_POLICY


@router.delete(
    "/account",
    response_model=AccountDeleteResponse,
    summary="Delete account and personal data",
    dependencies=[Depends(rate_limit("write"))],
)
def delete_my_account(
    payload: AccountDeleteRequest = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Permanently close the authenticated user's account, delete/anonymize personal data, and revoke access.

    Requires `confirm=true` and `confirmation_phrase='DELETE MY ACCOUNT'`.
    See `GET /privacy/deletion-policy` for the full retention and anonymization policy.
    """
    if payload.confirm is not True or payload.confirmation_phrase.strip() != "DELETE MY ACCOUNT":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Explicit confirmation required: set confirm=true and "
                "confirmation_phrase='DELETE MY ACCOUNT'. "
                "Inspect GET /privacy/deletion-policy before confirming."
            ),
        )

    now = datetime.now(timezone.utc)
    anonymized_suffix = uuid.uuid4().hex[:12]

    try:
        # 1. Ensure consent records exist so final withdrawal audit can be recorded cleanly
        _, consent_map = ensure_user_privacy_defaults(db, current_user.id)

        # 2. Delete personal profile, check-ins, and privacy preferences
        db.query(Profile).filter(Profile.user_id == current_user.id).delete(
            synchronize_session=False
        )
        db.query(CheckIn).filter(CheckIn.user_id == current_user.id).delete(
            synchronize_session=False
        )
        db.query(PrivacyPreference).filter(
            PrivacyPreference.user_id == current_user.id
        ).delete(synchronize_session=False)
        db.query(MatchEvent).filter(
            MatchEvent.user_id == current_user.id
        ).delete(synchronize_session=False)

        # 3. Anonymize support requests while keeping non-PII category/city/status for demand accuracy
        db.query(SupportRequest).filter(
            SupportRequest.user_id == current_user.id
        ).update(
            {
                SupportRequest.description: "[redacted upon account deletion]",
                SupportRequest.is_anonymous: True,
            },
            synchronize_session=False,
        )

        # 4. Close active community memberships while preserving membership history
        db.query(CommunityMembership).filter(
            CommunityMembership.user_id == current_user.id,
            CommunityMembership.status == "active",
        ).update(
            {
                CommunityMembership.status: "left",
                CommunityMembership.left_at: now,
            },
            synchronize_session=False,
        )

        # 5. Withdraw all consents and record final withdrawal in audit log
        for category, consent in consent_map.items():
            if consent.granted:
                previous = consent.granted
                consent.granted = False
                consent.withdrawn_at = now
                db.add(
                    ConsentAuditLog(
                        user_id=current_user.id,
                        category=category,
                        action="withdrawn",
                        previous_granted=previous,
                        new_granted=False,
                    )
                )

        # 6. Scrub PII and revoke account credentials/access
        current_user.email = f"deleted_{current_user.id}_{anonymized_suffix}@deleted.invisible.local"
        current_user.username = f"deleted_user_{current_user.id}_{anonymized_suffix}"
        current_user.hashed_password = "!ACCOUNT_DELETED"
        current_user.is_active = False
        current_user.is_admin = False
        current_user.deleted_at = now

        db.commit()
    except Exception:
        db.rollback()
        raise

    return AccountDeleteResponse(
        message="Account closed, personal data deleted or anonymized, and access revoked.",
        account_revoked=True,
        deleted_immediately=DELETION_POLICY.deleted_immediately,
        anonymized_and_retained=DELETION_POLICY.anonymized_and_retained,
        protected_community_records=DELETION_POLICY.protected_community_records,
    )
