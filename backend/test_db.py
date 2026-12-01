
from database import engine

try:
    with engine.connect() as connection:
        print("SUCCESS: PostgreSQL connected!")
except Exception as e:
    print("ERROR: Database connection failed!")
    print(e)
