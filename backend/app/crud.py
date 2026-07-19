from sqlalchemy.orm import Session
from . import models, schemas, auth

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def get_user(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_users(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.User).offset(skip).limit(limit).all()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        name=user.name,
        hashed_password=hashed_password,
        role=user.role,
        batch_id=user.batch_id
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user_batch(db: Session, user_id: int, batch_id: int):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user:
        user.batch_id = batch_id
        db.commit()
        db.refresh(user)
    return user

def get_batches(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Batch).offset(skip).limit(limit).all()

def create_batch(db: Session, batch: schemas.BatchCreate):
    db_batch = models.Batch(name=batch.name, schedule=batch.schedule)
    db.add(db_batch)
    db.commit()
    db.refresh(db_batch)
    return db_batch

def get_attendances_by_student(db: Session, student_id: int):
    return db.query(models.Attendance).filter(models.Attendance.student_id == student_id).all()

def create_attendance(db: Session, attendance: schemas.AttendanceCreate):
    db_att = db.query(models.Attendance).filter(
        models.Attendance.student_id == attendance.student_id,
        models.Attendance.date == attendance.date,
    ).first()
    if db_att:
        db_att.status = attendance.status
        db.commit()
        db.refresh(db_att)
        return db_att
    db_att = models.Attendance(**attendance.model_dump())
    db.add(db_att)
    db.commit()
    db.refresh(db_att)
    return db_att

def get_fees_by_student(db: Session, student_id: int):
    return db.query(models.Fee).filter(models.Fee.student_id == student_id).all()

def get_fees(db: Session, skip: int = 0, limit: int = 200):
    return db.query(models.Fee).order_by(models.Fee.due_date.asc()).offset(skip).limit(limit).all()

def create_fee(db: Session, fee: schemas.FeeCreate):
    db_fee = models.Fee(**fee.model_dump())
    db.add(db_fee)
    db.commit()
    db.refresh(db_fee)
    return db_fee

def pay_fee(db: Session, fee_id: int):
    import uuid
    from datetime import date
    fee = db.query(models.Fee).filter(models.Fee.id == fee_id).first()
    if fee:
        fee.status = "Paid"
        fee.payment_date = date.today()
        fee.invoice_id = str(uuid.uuid4()).split("-")[0].upper()
        db.commit()
        db.refresh(fee)
    return fee

def get_revenue_stats(db: Session) -> schemas.RevenueStats:
    fees = db.query(models.Fee).all()
    total_rev = sum(f.amount for f in fees if f.status == "Paid")
    total_pend = sum(f.amount for f in fees if f.status != "Paid")
    paid_count = sum(1 for f in fees if f.status == "Paid")
    pending_count = len(fees) - paid_count
    return schemas.RevenueStats(
        total_revenue=total_rev,
        total_pending=total_pend,
        paid_count=paid_count,
        pending_count=pending_count
    )

def create_exam(db: Session, exam: schemas.ExamCreate):
    db_exam = models.Exam(**exam.model_dump())
    db.add(db_exam)
    db.commit()
    db.refresh(db_exam)
    return db_exam

def get_exams_by_batch(db: Session, batch_id: int):
    return db.query(models.Exam).filter(models.Exam.batch_id == batch_id).all()

def create_grade(db: Session, grade: schemas.GradeCreate):
    db_grade = models.Grade(**grade.model_dump())
    db.add(db_grade)
    db.commit()
    db.refresh(db_grade)
    return db_grade

def get_grades_by_student(db: Session, student_id: int):
    return db.query(models.Grade).filter(models.Grade.student_id == student_id).all()

def create_study_material(db: Session, material: schemas.StudyMaterialCreate, teacher_id: int):
    db_material = models.StudyMaterial(**material.model_dump(), uploaded_by=teacher_id)
    db.add(db_material)
    db.commit()
    db.refresh(db_material)
    return db_material

def get_study_materials_by_batch(db: Session, batch_id: int):
    return db.query(models.StudyMaterial).filter(models.StudyMaterial.batch_id == batch_id).all()
