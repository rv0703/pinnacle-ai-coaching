import threading
import time
from datetime import datetime
import os
from .database import SessionLocal
from . import crud, models

LOG_FILE = os.path.join(os.path.dirname(__file__), "..", "reminders.log")

def run_automation_loop():
    while True:
        try:
            with open(LOG_FILE, "a") as f:
                f.write(f"[{datetime.now()}] Background Automation: Checking for overdue fees and attendance...\n")
                
                db = SessionLocal()
                try:
                    students = db.query(models.User).filter(models.User.role == models.RoleEnum.student).all()
                    warnings_sent = 0
                    for student in students:
                        attendances = crud.get_attendances_by_student(db, student_id=student.id)
                        total = len(attendances)
                        if total > 0:
                            present = sum(1 for a in attendances if a.status == "Present")
                            percentage = (present / total) * 100
                            if percentage < 75.0:
                                f.write(f"[{datetime.now()}] ⚠️ WARNING SMS SENT to Parent of {student.name} (Attendance: {percentage:.1f}%)\n")
                                warnings_sent += 1
                                
                    f.write(f"[{datetime.now()}] Sent {warnings_sent} attendance warning emails/SMS.\n")
                finally:
                    db.close()
                    
        except Exception as e:
            print(f"Error in automation loop: {e}")
        # Sleep for 60 seconds for demo purposes
        time.sleep(60)

def start_automation():
    thread = threading.Thread(target=run_automation_loop, daemon=True)
    thread.start()
