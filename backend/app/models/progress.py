from sqlalchemy import Column, Integer, String, ForeignKey, JSON, Boolean, Float, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Module(Base):
    __tablename__ = "modules"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(Text)
    order = Column(Integer)
    lessons = relationship("Lesson", back_populates="module")


class Lesson(Base):
    __tablename__ = "lessons"
    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, ForeignKey("modules.id"))
    title = Column(String, index=True)
    content_mdx = Column(Text)
    order = Column(Integer)
    module = relationship("Module", back_populates="lessons")
    quizzes = relationship("Quiz", back_populates="lesson")


class Quiz(Base):
    __tablename__ = "quizzes"
    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id"))
    question = Column(Text)
    options = Column(JSON)  # List of strings
    correct_option_index = Column(Integer)
    lesson = relationship("Lesson", back_populates="quizzes")


class Challenge(Base):
    __tablename__ = "challenges"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    description = Column(Text)
    reference_circuit_json = Column(JSON)
    tolerance = Column(Float, default=0.01)


class Progress(Base):
    __tablename__ = "progress"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    lesson_id = Column(Integer, ForeignKey("lessons.id"))
    completed = Column(Boolean, default=False)
    score = Column(Float, default=0.0)


class SavedCircuit(Base):
    __tablename__ = "saved_circuits"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    circuit_json = Column(JSON, nullable=False)


class LearnerProfile(Base):
    __tablename__ = "learner_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    display_name = Column(String, nullable=True)
    research_focus = Column(String, nullable=True)
    streak_days = Column(Integer, default=1, nullable=False)
    last_login_date = Column(String, nullable=True)
    xp = Column(Integer, default=0, nullable=False)
    level = Column(Integer, default=1, nullable=False)
    module_progress = Column(JSON, default=dict, nullable=False)
    completed_challenges = Column(JSON, default=list, nullable=False)
    quiz_scores = Column(JSON, default=dict, nullable=False)
    activity_log = Column(JSON, default=dict, nullable=False)
