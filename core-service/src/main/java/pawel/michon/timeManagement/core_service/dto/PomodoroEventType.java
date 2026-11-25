package pawel.michon.timeManagement.core_service.dto;

//What the user did with their Pomodoro timer. Must match PomodoroEventType in helper-service
public enum PomodoroEventType {
    STARTED,
    PAUSED,
    RESUMED,
    //The alarm of a finished session was stopped (POST /pomodoro/acknowledge)
    STOPPED,
    //A running or paused session was cancelled before it finished (POST /pomodoro/reset)
    RESET
}
