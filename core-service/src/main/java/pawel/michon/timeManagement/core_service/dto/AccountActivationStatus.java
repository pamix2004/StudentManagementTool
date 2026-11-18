package pawel.michon.timeManagement.core_service.dto;

public enum AccountActivationStatus {
    // the account was activated by this request
    ACTIVATED,
    // the account had already been activated before, e.g. the link was clicked twice
    ALREADY_ACTIVATED
}
