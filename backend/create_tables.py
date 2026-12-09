
from database import Base, engine

#import all models
from models.user import User
from models.profile import Profile
from models.checkin import CheckIn
from models.community import Community
from models.support_request import SupportRequest
from models.resource import Resource
from models.membership import CommunityMembership
from models.privacy import UserConsent, ConsentAuditLog, PrivacyPreference
from models.impact import MatchEvent, ParticipationRecord
from models.charity_event import CharityEvent, CharityEventCommunity, CharityEventParticipant

# Create all registered database tables
Base.metadata.create_all(bind=engine)


print("SUCCESS: Database tables created!")
