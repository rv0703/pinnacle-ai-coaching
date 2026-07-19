from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import List
import random
import os
from jose import JWTError, jwt

from . import models, schemas, crud, auth
from .database import engine, get_db
from .automation import start_automation

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Coaching Centre API", version="1.0.0")

allowed_origins = []
for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:8000").split(","):
    origin = origin.strip().rstrip("/")
    if not origin:
        continue
    allowed_origins.append(origin)
    if not origin.startswith(("http://", "https://")):
        allowed_origins.extend([f"https://{origin}", f"http://{origin}"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

@app.get("/health", tags=["system"])
def health_check():
    return {"status": "ok"}

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("email")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = crud.get_user_by_email(db, email=token_data.email)
    if user is None:
        raise credentials_exception
    return user

async def get_current_active_admin(current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.RoleEnum.admin:
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return current_user

async def get_current_active_teacher(current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [models.RoleEnum.admin, models.RoleEnum.teacher]:
        raise HTTPException(status_code=400, detail="Not enough permissions")
    return current_user

@app.on_event("startup")
def startup_event():
    start_automation()

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, email=form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"email": user.email, "role": user.role.value}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/users/", response_model=schemas.UserResponse)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    # Accounts are provisioned by an administrator; public registration is not enabled.
    # Keep the dependency optional for the bootstrap script, which calls the CRUD layer.
    raise HTTPException(status_code=401, detail="Administrator access required")

@app.post("/admin/users/", response_model=schemas.UserResponse)
def create_user_as_admin(user: schemas.UserCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db=db, user=user)

@app.get("/users/me/", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.get("/users/", response_model=List[schemas.UserResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    users = crud.get_users(db, skip=skip, limit=limit)
    return users

class UserBatchUpdate(schemas.BaseModel):
    batch_id: int

@app.patch("/users/{user_id}", response_model=schemas.UserResponse)
def update_user_batch(user_id: int, update: UserBatchUpdate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    user = crud.update_user_batch(db, user_id=user_id, batch_id=update.batch_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/batches/", response_model=schemas.BatchResponse)
def create_batch(batch: schemas.BatchCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    return crud.create_batch(db=db, batch=batch)

@app.get("/batches/", response_model=List[schemas.BatchResponse])
def read_batches(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    batches = crud.get_batches(db, skip=skip, limit=limit)
    return batches

@app.get("/students/", response_model=List[schemas.UserResponse])
def read_students(db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    """Returns all students. Accessible by teachers and admins."""
    return db.query(models.User).filter(models.User.role == models.RoleEnum.student).all()

@app.post("/attendance/", response_model=schemas.AttendanceResponse)
def create_attendance(attendance: schemas.AttendanceCreate, db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    student = crud.get_user(db, attendance.student_id)
    if not student or student.role != models.RoleEnum.student:
        raise HTTPException(status_code=404, detail="Student not found")
    if attendance.status not in {"Present", "Absent"}:
        raise HTTPException(status_code=422, detail="Status must be Present or Absent")
    return crud.create_attendance(db=db, attendance=attendance)

@app.get("/attendance/batch/{batch_id}", response_model=List[schemas.AttendanceResponse])
def read_attendance_by_batch(batch_id: int, date: str = None, db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    """Get attendance records for all students in a batch, optionally filtered by date."""
    students = db.query(models.User).filter(
        models.User.role == models.RoleEnum.student,
        models.User.batch_id == batch_id
    ).all()
    student_ids = [s.id for s in students]
    query = db.query(models.Attendance).filter(models.Attendance.student_id.in_(student_ids))
    if date:
        from datetime import date as date_type
        query = query.filter(models.Attendance.date == date_type.fromisoformat(date))
    return query.all()


@app.get("/attendance/me/", response_model=List[schemas.AttendanceResponse])
def read_my_attendance(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return crud.get_attendances_by_student(db, student_id=current_user.id)

def calculate_attendance_stats(student_id: int, db: Session) -> schemas.AttendanceStats:
    attendances = crud.get_attendances_by_student(db, student_id=student_id)
    total = len(attendances)
    present = sum(1 for a in attendances if a.status == "Present")
    absent = total - present
    percentage = (present / total * 100) if total > 0 else 0.0
    return schemas.AttendanceStats(
        student_id=student_id,
        total_classes=total,
        total_present=present,
        total_absent=absent,
        attendance_percentage=round(percentage, 2)
    )

@app.get("/attendance/me/stats", response_model=schemas.AttendanceStats)
def read_my_attendance_stats(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return calculate_attendance_stats(current_user.id, db)

@app.get("/attendance/stats/all", response_model=List[schemas.AttendanceStats])
def read_all_attendance_stats(db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    students = db.query(models.User).filter(models.User.role == models.RoleEnum.student).all()
    return [calculate_attendance_stats(student.id, db) for student in students]

@app.post("/fees/", response_model=schemas.FeeResponse)
def create_fee(fee: schemas.FeeCreate, db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    return crud.create_fee(db=db, fee=fee)

@app.get("/fees/me/", response_model=List[schemas.FeeResponse])
def read_my_fees(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return crud.get_fees_by_student(db, student_id=current_user.id)

@app.get("/fees/", response_model=List[schemas.FeeResponse])
def read_all_fees(db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    return crud.get_fees(db)

@app.post("/fees/{fee_id}/pay", response_model=schemas.FeeResponse)
def pay_fee_endpoint(fee_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Mocking a payment gateway flow
    fee = db.query(models.Fee).filter(models.Fee.id == fee_id).first()
    if not fee or (current_user.role != models.RoleEnum.admin and fee.student_id != current_user.id):
        raise HTTPException(status_code=404, detail="Fee not found")
    fee = crud.pay_fee(db, fee_id=fee_id)
    if not fee:
        raise HTTPException(status_code=404, detail="Fee not found")
    return fee

@app.get("/fees/stats", response_model=schemas.RevenueStats)
def read_revenue_stats(db: Session = Depends(get_db), admin: models.User = Depends(get_current_active_admin)):
    return crud.get_revenue_stats(db)

@app.post("/exams/", response_model=schemas.ExamResponse)
def create_exam_endpoint(exam: schemas.ExamCreate, db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    return crud.create_exam(db=db, exam=exam)

@app.get("/exams/batch/{batch_id}", response_model=List[schemas.ExamResponse])
def read_exams_by_batch(batch_id: int, db: Session = Depends(get_db)):
    return crud.get_exams_by_batch(db, batch_id=batch_id)

@app.post("/grades/", response_model=schemas.GradeResponse)
def create_grade_endpoint(grade: schemas.GradeCreate, db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    return crud.create_grade(db=db, grade=grade)

@app.get("/grades/me/", response_model=List[schemas.GradeResponse])
def read_my_grades(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return crud.get_grades_by_student(db, student_id=current_user.id)

@app.post("/materials/", response_model=schemas.StudyMaterialResponse)
def create_study_material_endpoint(material: schemas.StudyMaterialCreate, db: Session = Depends(get_db), teacher: models.User = Depends(get_current_active_teacher)):
    return crud.create_study_material(db=db, material=material, teacher_id=teacher.id)

@app.get("/materials/batch/{batch_id}", response_model=List[schemas.StudyMaterialResponse])
def read_materials_by_batch(batch_id: int, db: Session = Depends(get_db)):
    return crud.get_study_materials_by_batch(db, batch_id=batch_id)

class ChatMessage(schemas.BaseModel):
    message: str

@app.post("/ai/chat")
def chat_with_ai(chat: ChatMessage, current_user: models.User = Depends(get_current_user)):
    # Mock AI response
    responses = [
        "That's a great question! Based on the syllabus, you should focus on the core principles first.",
        "I can help with that. The formula you are looking for is related to the latest chapter.",
        "Please review the lecture notes from last week, the answer is detailed there.",
        "Good effort! The correct approach involves breaking down the problem into smaller steps."
    ]
    if "schedule" in chat.message.lower():
        return {"reply": "You can view your schedule in the student portal dashboard!"}
    if "fee" in chat.message.lower():
        return {"reply": "Fee details are available in the fees section. Let me know if you need help navigating."}
    
    return {"reply": random.choice(responses)}

@app.post("/ai/quiz", response_model=schemas.QuizResponse)
def generate_quiz(req: schemas.QuizRequest, current_user: models.User = Depends(get_current_user)):
    # Mocking an AI generating a quiz based on a topic
    questions = [
        schemas.QuizQuestion(
            id=1,
            question=f"What is the most fundamental concept in {req.topic}?",
            options=["Option A", "Option B", "Option C", "Option D"],
            correct_answer="Option B"
        ),
        schemas.QuizQuestion(
            id=2,
            question=f"Which of the following describes a key mechanism of {req.topic}?",
            options=["Mechanism 1", "Mechanism 2", "Mechanism 3", "Mechanism 4"],
            correct_answer="Mechanism 3"
        ),
        schemas.QuizQuestion(
            id=3,
            question=f"If you apply the principles of {req.topic}, what is the expected outcome?",
            options=["Outcome X", "Outcome Y", "Outcome Z", "Outcome W"],
            correct_answer="Outcome X"
        )
    ]
    return schemas.QuizResponse(topic=req.topic, questions=questions)

@app.post("/ai/plan", response_model=schemas.StudyPlanResponse)
def generate_study_plan(req: schemas.StudyPlanRequest, current_user: models.User = Depends(get_current_user)):
    # Mocking AI generation of a 7-day study plan based on weak subjects
    plan = []
    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    
    subjects_to_focus = req.weak_subjects if req.weak_subjects else ["General Review"]
    
    for i, day in enumerate(days):
        # Rotate through weak subjects
        subject = subjects_to_focus[i % len(subjects_to_focus)]
        
        task = "Review core concepts and complete practice questions."
        if i == 6: # Sunday
            task = "Take a full-length mock test and analyze mistakes."
            
        plan.append(schemas.StudyTask(
            day=day,
            subject=subject,
            task=task,
            duration=f"{random.randint(1, 3)} hours"
        ))
        
    return schemas.StudyPlanResponse(plan=plan)
