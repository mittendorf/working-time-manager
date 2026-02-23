from sqlalchemy.orm import Session
from sqlalchemy import func
from uuid import UUID
from datetime import date
from . import models, schemas

def get_project(db: Session, project_id: UUID):
    return db.query(models.Project).filter(models.Project.id == project_id).first()

def get_projects(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Project).offset(skip).limit(limit).all()

def create_project(db: Session, project: schemas.ProjectCreate):
    db_project = models.Project(
        code=project.code,
        assignment_date=project.assignment_date,
        status=project.status
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project

def update_project(db: Session, project_id: UUID, project_update: schemas.ProjectUpdate):
    db_project = get_project(db, project_id)
    if db_project:
        update_data = project_update.dict(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_project, key, value)
        db.commit()
        db.refresh(db_project)
    return db_project

def get_monthly_budgets(db: Session, project_id: UUID):
    return db.query(models.MonthlyBudget).filter(models.MonthlyBudget.project_id == project_id).all()

def update_monthly_budget(db: Session, project_id: UUID, year_month: str, budget: schemas.MonthlyBudgetUpdate):
    db_budget = db.query(models.MonthlyBudget).filter(
        models.MonthlyBudget.project_id == project_id,
        models.MonthlyBudget.year_month == year_month
    ).first()
    
    if db_budget:
        db_budget.target_hours = budget.target_hours
    else:
        db_budget = models.MonthlyBudget(
            project_id=project_id,
            year_month=year_month,
            target_hours=budget.target_hours
        )
        db.add(db_budget)
    db.commit()
    db.refresh(db_budget)
    return db_budget

def get_daily_logs(db: Session, project_id: UUID):
    return db.query(models.DailyLog).filter(models.DailyLog.project_id == project_id).all()

def create_daily_log(db: Session, project_id: UUID, log: schemas.DailyLogCreate):
    # Check if a log for this date already exists
    existing_log = db.query(models.DailyLog).filter(
        models.DailyLog.project_id == project_id,
        models.DailyLog.date == log.date
    ).first()

    if existing_log:
        existing_log.worked_hours = log.worked_hours
        db_log = existing_log
    else:
        db_log = models.DailyLog(
            project_id=project_id,
            date=log.date,
            worked_hours=log.worked_hours
        )
        db.add(db_log)

    db.commit()
    db.refresh(db_log)
    return db_log

def get_dashboard_summary(db: Session):
    # Process project overall summary
    projects = db.query(models.Project).all()
    project_results = []
    
    # We could do this purely in SQL but for simplicity doing logic here
    # or combined queries:
    all_budgets = db.query(models.MonthlyBudget).all()
    all_logs = db.query(models.DailyLog).all()
    
    for p in projects:
        p_budgets = sum(b.target_hours for b in all_budgets if b.project_id == p.id)
        p_logs = sum(l.worked_hours for l in all_logs if l.project_id == p.id)
        project_results.append(schemas.DashboardProjectStatus(
            project_id=p.id,
            project_code=p.code,
            total_target_hours=p_budgets,
            total_worked_hours=p_logs,
            deficit_hours=p_budgets - p_logs
        ))

    # Process monthly summary across all projects
    monthly_data = {}
    for b in all_budgets:
        if b.year_month not in monthly_data:
            monthly_data[b.year_month] = {"target": 0.0, "worked": 0.0}
        monthly_data[b.year_month]["target"] += b.target_hours
        
    for l in all_logs:
        ym = l.date.strftime("%Y-%m")
        if ym not in monthly_data:
            monthly_data[ym] = {"target": 0.0, "worked": 0.0}
        monthly_data[ym]["worked"] += l.worked_hours
        
    monthly_results = []
    for ym, data in sorted(monthly_data.items()):
        monthly_results.append(schemas.DashboardMonthlyStatus(
            year_month=ym,
            total_target_hours=data["target"],
            total_worked_hours=data["worked"],
            deficit_hours=data["target"] - data["worked"]
        ))
        
    return schemas.DashboardSummaryResponse(
        projects=project_results,
        monthly=monthly_results
    )
