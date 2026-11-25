package pawel.michon.timeManagement.helper_service.dto;

//What the user did with their Pomodoro timer. Must match PomodoroEventType in core-service
public enum PomodoroEventType {
    STARTED,
    PAUSED,
    RESUMED,
    //The alarm of a finished session was stopped
    STOPPED,
    //A running or paused session was cancelled before it finished (POST /pomodoro/reset)
    RESET
}
