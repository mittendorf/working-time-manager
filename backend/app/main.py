from fastapi import FastAPI, Depends, HTTPException, Security
from fastapi.security.api_key import APIKeyHeader
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import date
from typing import List
import os
from . import crud, models, schemas
from .database import engine, get_db

models.Base.metadata.create_all(bind=engine)

API_SHARED_KEY = os.getenv("API_SHARED_KEY", "default_secret_key")
api_key_header = APIKeyHeader(name="x-api-key", auto_error=True)

async def verify_api_key(api_key: str = Security(api_key_header)):
    if api_key != API_SHARED_KEY:
        raise HTTPException(status_code=403, detail="Forbidden: Invalid API Key")

app = FastAPI(title="Working Time Manager API", dependencies=[Depends(verify_api_key)])

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/projects", response_model=List[schemas.Project])
def read_projects(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    projects = crud.get_projects(db, skip=skip, limit=limit)
    return projects

@app.post("/api/projects", response_model=schemas.Project)
def create_project(project: schemas.ProjectCreate, db: Session = Depends(get_db)):
    return crud.create_project(db=db, project=project)

@app.get("/api/projects/{project_id}", response_model=schemas.Project)
def read_project(project_id: UUID, db: Session = Depends(get_db)):
    db_project = crud.get_project(db, project_id=project_id)
    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return db_project

@app.patch("/api/projects/{project_id}", response_model=schemas.Project)
def update_project(project_id: UUID, project_update: schemas.ProjectUpdate, db: Session = Depends(get_db)):
    db_project = crud.update_project(db, project_id, project_update)
    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return db_project

@app.get("/api/projects/{project_id}/budgets", response_model=List[schemas.MonthlyBudget])
def read_monthly_budgets(project_id: UUID, db: Session = Depends(get_db)):
    return crud.get_monthly_budgets(db, project_id=project_id)

@app.put("/api/projects/{project_id}/budgets/{year_month}", response_model=schemas.MonthlyBudget)
def update_monthly_budget(project_id: UUID, year_month: str, budget: schemas.MonthlyBudgetUpdate, db: Session = Depends(get_db)):
    db_project = crud.get_project(db, project_id=project_id)
    if db_project and db_project.status == "archived":
        raise HTTPException(status_code=400, detail="Cannot modify a budget for an archived project.")
    return crud.update_monthly_budget(db, project_id=project_id, year_month=year_month, budget=budget)

@app.get("/api/projects/{project_id}/logs", response_model=List[schemas.DailyLog])
def read_daily_logs(project_id: UUID, db: Session = Depends(get_db)):
    return crud.get_daily_logs(db, project_id=project_id)

@app.post("/api/projects/{project_id}/logs", response_model=schemas.DailyLog)
def create_daily_log(project_id: UUID, log: schemas.DailyLogCreate, db: Session = Depends(get_db)):
    db_project = crud.get_project(db, project_id=project_id)
    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Validation: Date must be >= assignment_date
    if log.date < db_project.assignment_date:
        raise HTTPException(status_code=400, detail="Cannot log work before the project assignment date.")
    if db_project.status == "archived":
        raise HTTPException(status_code=400, detail="Cannot log work for an archived project.")
        
    return crud.create_daily_log(db=db, project_id=project_id, log=log)

@app.get("/api/dashboard/summary", response_model=schemas.DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db)):
    return crud.get_dashboard_summary(db)

@app.get("/api/projects/{project_id}/variance", response_model=schemas.ProjectVarianceResponse)
def read_project_variance(project_id: UUID, db: Session = Depends(get_db)):
    db_project = crud.get_project(db, project_id=project_id)
    if db_project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return crud.get_project_variance(db, project_id=project_id)

@app.delete("/api/projects/{project_id}")
def delete_project(project_id: UUID, db: Session = Depends(get_db)):
    db_project = crud.delete_project(db, project_id=project_id)
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"ok": True}

@app.delete("/api/projects/{project_id}/budgets/{year_month}")
def delete_monthly_budget(project_id: UUID, year_month: str, db: Session = Depends(get_db)):
    db_budget = crud.delete_monthly_budget(db, project_id=project_id, year_month=year_month)
    if not db_budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return {"ok": True}

@app.delete("/api/projects/{project_id}/logs/{log_id}")
def delete_daily_log(project_id: UUID, log_id: UUID, db: Session = Depends(get_db)):
    db_log = crud.delete_daily_log(db, project_id=project_id, log_id=log_id)
    if not db_log:
        raise HTTPException(status_code=404, detail="Log not found")
    return {"ok": True}
