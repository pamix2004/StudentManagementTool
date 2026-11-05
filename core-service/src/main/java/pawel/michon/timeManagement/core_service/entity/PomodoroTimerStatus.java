package pawel.michon.timeManagement.core_service.entity;

//Names must match the MySQL ENUM('RUNNING', 'PAUSED', 'ACKNOWLEDGED') values exactly
public enum PomodoroTimerStatus {
    RUNNING,
    PAUSED,
    ACKNOWLEDGED
}
