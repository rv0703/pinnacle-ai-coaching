from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Date, Float, Enum as SQLEnum
from sqlalchemy.orm import relationship
import enum
from .database import Base

class RoleEnum(str, enum.Enum):
    admin = "admin"
    student = "student"
    teacher = "teacher"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    name = Column(String, nullable=False)
    role = Column(SQLEnum(RoleEnum), default=RoleEnum.student, nullable=False)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True) # Only for students

    batch = relationship("Batch", back_populates="students")
    attendances = relationship("Attendance", back_populates="student")
    fees = relationship("Fee", back_populates="student")
    reports = relationship("PerformanceReport", back_populates="student")
    grades = relationship("Grade", back_populates="student")

class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    schedule = Column(String, nullable=False) # e.g. "Mon-Wed-Fri 10:00 AM"

    students = relationship("User", back_populates="batch")
    exams = relationship("Exam", back_populates="batch")
    study_materials = relationship("StudyMaterial", back_populates="batch")

class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String, nullable=False) # "Present" or "Absent"

    student = relationship("User", back_populates="attendances")

class Fee(Base):
    __tablename__ = "fees"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    due_date = Column(Date, nullable=False)
    status = Column(String, nullable=False) # "Paid", "Pending", "Overdue"
    invoice_id = Column(String, nullable=True) # generated on payment
    payment_date = Column(Date, nullable=True)

    student = relationship("User", back_populates="fees")

class PerformanceReport(Base):
    __tablename__ = "performance_reports"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    subject = Column(String, nullable=False)
    score = Column(Float, nullable=False)
    remarks = Column(String, nullable=True)
    
    student = relationship("User", back_populates="reports")

class Exam(Base):
    __tablename__ = "exams"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False)
    name = Column(String, nullable=False)
    date = Column(Date, nullable=False)
    max_score = Column(Float, nullable=False)

    batch = relationship("Batch", back_populates="exams")
    grades = relationship("Grade", back_populates="exam")

class Grade(Base):
    __tablename__ = "grades"

    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Float, nullable=False)
    remarks = Column(String, nullable=True)

    exam = relationship("Exam", back_populates="grades")
    student = relationship("User", back_populates="grades")

class StudyMaterial(Base):
    __tablename__ = "study_materials"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    link = Column(String, nullable=False) # e.g. GDrive link
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False) # Teacher ID

    batch = relationship("Batch", back_populates="study_materials")
    teacher = relationship("User")
