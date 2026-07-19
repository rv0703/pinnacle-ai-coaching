from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional, List
from .models import RoleEnum

# Token
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: str | None = None

# User
class UserBase(BaseModel):
    email: EmailStr
    name: str

class UserCreate(UserBase):
    password: str
    role: RoleEnum = RoleEnum.student
    batch_id: Optional[int] = None

class UserResponse(UserBase):
    id: int
    role: RoleEnum
    batch_id: Optional[int] = None

    class Config:
        from_attributes = True

# Batch
class BatchBase(BaseModel):
    name: str
    schedule: str

class BatchCreate(BatchBase):
    pass

class BatchResponse(BatchBase):
    id: int

    class Config:
        from_attributes = True

# Attendance
class AttendanceBase(BaseModel):
    date: date
    status: str

class AttendanceCreate(AttendanceBase):
    student_id: int

class AttendanceResponse(AttendanceBase):
    id: int
    student_id: int

    class Config:
        from_attributes = True

class AttendanceStats(BaseModel):
    student_id: int
    total_classes: int
    total_present: int
    total_absent: int
    attendance_percentage: float

# Fee
class FeeBase(BaseModel):
    amount: float
    due_date: date
    status: str
    invoice_id: Optional[str] = None
    payment_date: Optional[date] = None

class FeeCreate(FeeBase):
    student_id: int

class FeeResponse(FeeBase):
    id: int
    student_id: int

    class Config:
        from_attributes = True

class RevenueStats(BaseModel):
    total_revenue: float
    total_pending: float
    paid_count: int
    pending_count: int

# Performance Report
class ReportBase(BaseModel):
    subject: str
    score: float
    remarks: Optional[str] = None

class ReportCreate(ReportBase):
    student_id: int

class ReportResponse(ReportBase):
    id: int
    student_id: int

    class Config:
        from_attributes = True

# Exam
class ExamBase(BaseModel):
    name: str
    date: date
    max_score: float

class ExamCreate(ExamBase):
    batch_id: int

class ExamResponse(ExamBase):
    id: int
    batch_id: int

    class Config:
        from_attributes = True

# Grade
class GradeBase(BaseModel):
    score: float
    remarks: Optional[str] = None

class GradeCreate(GradeBase):
    exam_id: int
    student_id: int

class GradeResponse(GradeBase):
    id: int
    exam_id: int
    student_id: int

    class Config:
        from_attributes = True

# Study Material
class StudyMaterialBase(BaseModel):
    title: str
    description: Optional[str] = None
    link: str

class StudyMaterialCreate(StudyMaterialBase):
    batch_id: int

class StudyMaterialResponse(StudyMaterialBase):
    id: int
    batch_id: int
    uploaded_by: int

    class Config:
        from_attributes = True

# AI Features
class QuizRequest(BaseModel):
    topic: str

class QuizQuestion(BaseModel):
    id: int
    question: str
    options: List[str]
    correct_answer: str

class QuizResponse(BaseModel):
    topic: str
    questions: List[QuizQuestion]

class StudyPlanRequest(BaseModel):
    weak_subjects: List[str]

class StudyTask(BaseModel):
    day: str
    subject: str
    task: str
    duration: str

class StudyPlanResponse(BaseModel):
    plan: List[StudyTask]
