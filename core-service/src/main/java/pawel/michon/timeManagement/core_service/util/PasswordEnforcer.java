package pawel.michon.timeManagement.core_service.util;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.exception.InvalidPasswordException;

/*
* This class is used strictly for enforcing password policies specified
* */
@Component
public class PasswordEnforcer {
    public void checkPasswordStrength(String password) throws InvalidPasswordException {
        //
    }
}
