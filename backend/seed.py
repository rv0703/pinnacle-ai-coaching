import os
import sys
from datetime import date, timedelta
import random

# Add backend directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine
from app import models, schemas, crud, auth

def seed():
    models.Base.metadata.drop_all(bind=engine)
    models.Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()

    # Create admin
    admin = schemas.UserCreate(
        email="admin@coaching.com",
        name="Admin User",
        password="adminpassword",
        role=models.RoleEnum.admin
    )
    crud.create_user(db, admin)

    # Create batches
    batches = []
    for i in range(1, 6):
        batch = schemas.BatchCreate(
            name=f"Batch {i}",
            schedule=f"Mon-Wed-Fri 10:0{i} AM"
        )
        batches.append(crud.create_batch(db, batch))

    # Create 20 students
    for i in range(1, 21):
        batch = random.choice(batches)
        student = schemas.UserCreate(
            email=f"student{i}@test.com",
            name=f"Student {i}",
            password="password",
            role=models.RoleEnum.student,
            batch_id=batch.id
        )
        db_student = crud.create_user(db, student)

        # Seed attendance
        for j in range(5):
            att = schemas.AttendanceCreate(
                date=date.today() - timedelta(days=j),
                status=random.choice(["Present", "Present", "Absent"]),
                student_id=db_student.id
            )
            crud.create_attendance(db, att)
        
        # Seed fee
        fee = schemas.FeeCreate(
            amount=500.0,
            due_date=date.today() + timedelta(days=30),
            status=random.choice(["Paid", "Pending", "Overdue"]),
            student_id=db_student.id
        )
        crud.create_fee(db, fee)
    
    print("Database seeded successfully with admin (admin@coaching.com / adminpassword) and 20 students (e.g. student1@test.com / password).")

if __name__ == "__main__":
    seed()
