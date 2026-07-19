import os
import sys

# Add the parent directory to the path so we can import the app module
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine
from app import models, auth, crud, schemas
from datetime import date, timedelta

models.Base.metadata.create_all(bind=engine)

def init_db():
    db = SessionLocal()
    try:
        # Create admin
        admin = crud.get_user_by_email(db, "admin@coaching.com")
        if not admin:
            admin = models.User(
                email="admin@coaching.com",
                name="Admin User",
                hashed_password=auth.get_password_hash("adminpassword"),
                role=models.RoleEnum.admin
            )
            db.add(admin)
        
        # Create teacher
        teacher = crud.get_user_by_email(db, "teacher@coaching.com")
        if not teacher:
            teacher = models.User(
                email="teacher@coaching.com",
                name="Head Teacher",
                hashed_password=auth.get_password_hash("teacher123"),
                role=models.RoleEnum.teacher
            )
            db.add(teacher)

        # Create batches
        batches = db.query(models.Batch).all()
        if not batches:
            db.add(models.Batch(name="Batch A", schedule="Mon-Wed-Fri 10:00 AM"))
            db.add(models.Batch(name="Batch B", schedule="Tue-Thu-Sat 2:00 PM"))
        db.commit()

        # Create student
        student = crud.get_user_by_email(db, "student1@test.com")
        if not student:
            batch = db.query(models.Batch).first()
            student = models.User(
                email="student1@test.com",
                name="John Doe",
                hashed_password=auth.get_password_hash("student"),
                role=models.RoleEnum.student,
                batch_id=batch.id if batch else None
            )
            db.add(student)
            db.commit()
            db.refresh(student)

            # Assign some fees
            fee1 = models.Fee(
                student_id=student.id,
                amount=500.0,
                due_date=date.today() - timedelta(days=5),
                status="Pending"
            )
            fee2 = models.Fee(
                student_id=student.id,
                amount=500.0,
                due_date=date.today() - timedelta(days=35),
                status="Paid",
                payment_date=date.today() - timedelta(days=30),
                invoice_id="INV-ABC"
            )
            db.add(fee1)
            db.add(fee2)
            db.commit()
        
        print("Database initialized successfully.")
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
