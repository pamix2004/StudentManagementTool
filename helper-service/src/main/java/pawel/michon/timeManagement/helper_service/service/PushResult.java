package pawel.michon.timeManagement.helper_service.service;

//What happened to one push sent to Expo
public enum PushResult {
    //Expo accepted the push, it can still fail later on the way to the phone
    SENT,
    //Expo says the token is no longer valid (app uninstalled, data cleared), it should be deleted
    DEVICE_NOT_REGISTERED,
    //Any other problem (network, Expo down, other error), the token is kept
    FAILED
}
