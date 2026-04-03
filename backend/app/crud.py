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

def delete_project(db: Session, project_id: UUID):
    db_project = get_project(db, project_id)
    if db_project:
        db.delete(db_project)
        db.commit()
    return db_project

def delete_monthly_budget(db: Session, project_id: UUID, year_month: str):
    db_budget = db.query(models.MonthlyBudget).filter(
        models.MonthlyBudget.project_id == project_id,
        models.MonthlyBudget.year_month == year_month
    ).first()
    if db_budget:
        db.delete(db_budget)
        db.commit()
    return db_budget

def delete_daily_log(db: Session, project_id: UUID, log_id: UUID):
    db_log = db.query(models.DailyLog).filter(
        models.DailyLog.project_id == project_id,
        models.DailyLog.id == log_id
    ).first()
    if db_log:
        db.delete(db_log)
        db.commit()
    return db_log

def get_dashboard_summary(db: Session):
    # Process project overall summary (Active projects only for the project table)
    active_projects = db.query(models.Project).filter(models.Project.status == "active").all()
    project_results = []
    
    # All budgets and logs for monthly overall summary (including archived projects)
    all_budgets = db.query(models.MonthlyBudget).all()
    all_logs = db.query(models.DailyLog).all()
    
    for p in active_projects:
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

def get_project_variance(db: Session, project_id: UUID):
    budgets = db.query(models.MonthlyBudget).filter(models.MonthlyBudget.project_id == project_id).all()
    logs = db.query(models.DailyLog).filter(models.DailyLog.project_id == project_id).all()

    total_budget = sum(b.target_hours for b in budgets)
    total_worked = sum(l.worked_hours for l in logs)
    
    total_variance = schemas.VarianceTotal(
        target_hours=total_budget,
        worked_hours=total_worked,
        diff=total_worked - total_budget
    )

    monthly_worked_map = {}
    for l in logs:
        ym = l.date.strftime("%Y-%m")
        monthly_worked_map[ym] = monthly_worked_map.get(ym, 0.0) + l.worked_hours

    budget_map = {b.year_month: b.target_hours for b in budgets}
    all_yms = sorted(list(set(list(budget_map.keys()) + list(monthly_worked_map.keys()))))
    
    monthly_variances = []
    for ym in all_yms:
        tgt = budget_map.get(ym, 0.0)
        wrk = monthly_worked_map.get(ym, 0.0)
        monthly_variances.append(schemas.VarianceMonthly(
            year_month=ym,
            target_hours=tgt,
            worked_hours=wrk,
            diff=wrk - tgt
        ))

    cumulative_variances = []
    remaining_w = total_worked
    accum_budget = 0.0
    accum_worked = 0.0

    for i, ym in enumerate(all_yms):
        tgt = budget_map.get(ym, 0.0)
        accum_budget += tgt
        
        if i == len(all_yms) - 1:
            allocate = remaining_w
        else:
            allocate = min(remaining_w, tgt)
        
        remaining_w -= allocate
        accum_worked += allocate
        
        cumulative_variances.append(schemas.VarianceCumulative(
            year_month=ym,
            target_hours=accum_budget,
            worked_hours=accum_worked,
            diff=accum_worked - accum_budget
        ))

    return schemas.ProjectVarianceResponse(
        total=total_variance,
        monthly=monthly_variances,
        cumulative=cumulative_variances
    )
