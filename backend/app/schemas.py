from pydantic import BaseModel, Field, validator
from datetime import date
from uuid import UUID
from typing import Optional, List

class ProjectBase(BaseModel):
    code: str
    assignment_date: date
    status: str = "active"

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    code: Optional[str] = None
    assignment_date: Optional[date] = None
    status: Optional[str] = None

class Project(ProjectBase):
    id: UUID

    class Config:
        from_attributes = True

class MonthlyBudgetBase(BaseModel):
    year_month: str = Field(..., pattern=r"^\d{4}-\d{2}$")
    target_hours: float

class MonthlyBudgetCreate(MonthlyBudgetBase):
    pass

class MonthlyBudgetUpdate(BaseModel):
    target_hours: float

class MonthlyBudget(MonthlyBudgetBase):
    id: UUID
    project_id: UUID

    class Config:
        from_attributes = True

class DailyLogBase(BaseModel):
    date: date
    worked_hours: float

class DailyLogCreate(DailyLogBase):
    pass

class DailyLogUpdate(BaseModel):
    worked_hours: float

class DailyLog(DailyLogBase):
    id: UUID
    project_id: UUID

    class Config:
        from_attributes = True

# Dashboard sum
class DashboardProjectStatus(BaseModel):
    project_id: UUID
    project_code: str
    total_target_hours: float
    total_worked_hours: float
    deficit_hours: float

class DashboardMonthlyStatus(BaseModel):
    year_month: str
    total_target_hours: float
    total_worked_hours: float
    deficit_hours: float

class DashboardSummaryResponse(BaseModel):
    projects: List[DashboardProjectStatus]
    monthly: List[DashboardMonthlyStatus]

# Variance Details
class VarianceTotal(BaseModel):
    target_hours: float
    worked_hours: float
    diff: float

class VarianceMonthly(BaseModel):
    year_month: str
    target_hours: float
    worked_hours: float
    diff: float

class VarianceCumulative(BaseModel):
    year_month: str
    target_hours: float
    worked_hours: float
    diff: float

class ProjectVarianceResponse(BaseModel):
    total: VarianceTotal
    monthly: List[VarianceMonthly]
    cumulative: List[VarianceCumulative]
