from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from core.rate_limit import rate_limit
from dependencies import get_current_user, get_db
from models.resource import Resource
from models.user import User
from schemas.resource import ResourceCreate, ResourceResponse, ResourceUpdate

router = APIRouter(
    prefix="/resources",
    tags=["Resources"],
)


def _get_active_resource_or_404(resource_id: int, db: Session) -> Resource:
    """Return an active resource or raise HTTP 404."""
    resource = (
        db.query(Resource)
        .filter(Resource.id == resource_id, Resource.is_active == True)
        .first()
    )
    if resource is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found",
        )
    return resource


def _ensure_can_manage_resource(current_user: User, resource: Resource | None = None) -> None:
    """Ensure only admins or the resource's manager/creator can modify resources."""
    if current_user.is_admin:
        return
    if resource is not None and resource.created_by is not None and resource.created_by == current_user.id:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only authorized administrators or resource managers can manage resources",
    )


@router.post(
    "/",
    response_model=ResourceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a local resource",
    dependencies=[Depends(rate_limit("write"))],
)
def create_resource(
    resource_data: ResourceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new local resource (authorized administrator only)."""
    _ensure_can_manage_resource(current_user)

    new_resource = Resource(
        name=resource_data.name,
        description=resource_data.description,
        category=resource_data.category,
        city=resource_data.city,
        address=resource_data.address,
        contact_info=resource_data.contact_info,
        website=resource_data.website,
        external_slug=resource_data.external_slug,
        source_type=resource_data.source_type,
        organization_kind=resource_data.organization_kind,
        source_url=resource_data.source_url,
        volunteer_info=resource_data.volunteer_info,
        state_region=resource_data.state_region,
        country=resource_data.country,
        verification_status=resource_data.verification_status,
        verified_at=resource_data.verified_at,
        # Strictly admin-controlled and defaults to False unless explicitly set by an admin
        is_official_partner=(
            bool(resource_data.is_official_partner) if current_user.is_admin else False
        ),
        latitude=resource_data.latitude,
        longitude=resource_data.longitude,
        created_by=current_user.id,
    )

    db.add(new_resource)
    try:
        db.commit()
        db.refresh(new_resource)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A resource with this external_slug already exists",
        )

    return new_resource


@router.get(
    "/",
    response_model=list[ResourceResponse],
    summary="Discover active resources",
)
def list_resources(
    city: str | None = Query(default=None, max_length=100, description="Filter by city (case-insensitive)"),
    category: str | None = Query(default=None, max_length=100, description="Filter by category (case-insensitive)"),
    state_region: str | None = Query(default=None, max_length=100, description="Filter by state or region (case-insensitive)"),
    country: str | None = Query(default=None, max_length=80, description="Filter by country (case-insensitive)"),
    organization_kind: str | None = Query(default=None, max_length=60, description="Filter by organization kind (case-insensitive)"),
    source_type: str | None = Query(default=None, max_length=40, description="Filter by source type (case-insensitive)"),
    verification_status: str | None = Query(default=None, max_length=30, description="Filter by verification status"),
    q: str | None = Query(default=None, max_length=150, description="Search query across name, description, category, city, and address"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    """List active local resources with optional regional, organizational, and text filters."""
    query = db.query(Resource).filter(Resource.is_active == True)

    if city and city.strip():
        query = query.filter(func.lower(Resource.city) == city.strip().lower())

    if category and category.strip():
        query = query.filter(func.lower(Resource.category) == category.strip().lower())

    if state_region and state_region.strip():
        query = query.filter(func.lower(Resource.state_region) == state_region.strip().lower())

    if country and country.strip():
        query = query.filter(func.lower(Resource.country) == country.strip().lower())

    if organization_kind and organization_kind.strip():
        query = query.filter(func.lower(Resource.organization_kind) == organization_kind.strip().lower())

    if source_type and source_type.strip():
        query = query.filter(func.lower(Resource.source_type) == source_type.strip().lower())

    if verification_status and verification_status.strip():
        query = query.filter(func.lower(Resource.verification_status) == verification_status.strip().lower())

    if q and q.strip():
        pattern = f"%{q.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(func.coalesce(Resource.name, "")).like(pattern),
                func.lower(func.coalesce(Resource.description, "")).like(pattern),
                func.lower(func.coalesce(Resource.category, "")).like(pattern),
                func.lower(func.coalesce(Resource.city, "")).like(pattern),
                func.lower(func.coalesce(Resource.address, "")).like(pattern),
                func.lower(func.coalesce(Resource.volunteer_info, "")).like(pattern),
            )
        )

    return query.order_by(Resource.created_at.desc(), Resource.id.desc()).offset(offset).limit(limit).all()


@router.get(
    "/{resource_id}",
    response_model=ResourceResponse,
    summary="Get resource details",
)
def get_resource_by_id(
    resource_id: int,
    db: Session = Depends(get_db),
):
    """Retrieve an active resource by ID."""
    return _get_active_resource_or_404(resource_id, db)


@router.put(
    "/{resource_id}",
    response_model=ResourceResponse,
    summary="Update a resource",
    dependencies=[Depends(rate_limit("write"))],
)
def update_resource(
    resource_id: int,
    resource_data: ResourceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an active resource (authorized administrator or creator only)."""
    resource = _get_active_resource_or_404(resource_id, db)
    _ensure_can_manage_resource(current_user, resource)

    update_data = resource_data.model_dump(exclude_unset=True)
    if "is_official_partner" in update_data and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only authorized administrators can modify official partner status",
        )
    for field, value in update_data.items():
        if field == "name" and value is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Resource name cannot be null",
            )
        if field in {"source_type", "verification_status", "is_official_partner"} and value is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"{field} cannot be null",
            )
        setattr(resource, field, value)

    try:
        db.commit()
        db.refresh(resource)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A resource with this external_slug already exists",
        )

    return resource


@router.delete(
    "/{resource_id}",
    summary="Soft deactivate a resource",
    dependencies=[Depends(rate_limit("write"))],
)
def deactivate_resource(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Soft-deactivate an active resource (authorized administrator or creator only)."""
    resource = _get_active_resource_or_404(resource_id, db)
    _ensure_can_manage_resource(current_user, resource)

    resource.is_active = False
    db.commit()

    return {"message": "Resource deactivated successfully"}
