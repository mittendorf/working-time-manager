import uuid
from sqlalchemy import Column, String, Date, Float, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from .database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    assignment_date = Column(Date, nullable=False)
    status = Column(String, nullable=False, default="active") # active or archived

    budgets = relationship("MonthlyBudget", back_populates="project", cascade="all, delete-orphan")
    daily_logs = relationship("DailyLog", back_populates="project", cascade="all, delete-orphan")

class MonthlyBudget(Base):
    __tablename__ = "monthly_budgets"
    __table_args__ = (UniqueConstraint('project_id', 'year_month', name='uix_project_year_month'),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    year_month = Column(String(7), nullable=False) # 'YYYY-MM' format
    target_hours = Column(Float, nullable=False, default=0.0)

    project = relationship("Project", back_populates="budgets")

class DailyLog(Base):
    __tablename__ = "daily_logs"
    __table_args__ = (UniqueConstraint('project_id', 'date', name='uix_project_date'),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    project_id = Column(UUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    worked_hours = Column(Float, nullable=False)

    project = relationship("Project", back_populates="daily_logs")
