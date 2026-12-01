
from database import Base, engine

#import all models
from models.user import User
from models.profile import Profile
from models.checkin import CheckIn
from models.community import Community
from models.support_request import SupportRequest
from models.resource import Resource

# Create all registered database tables
Base.metadata.create_all(bind=engine)


print("SUCCESS: Database tables created!")
