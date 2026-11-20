package pawel.michon.timeManagement.core_service.dto;

//Tells helper-service how to read the details of an MqMessage. Must match MqMessageType in helper-service
public enum MqMessageType {
    EMAIL_EVENT,
    POMODORO_EVENT
}
