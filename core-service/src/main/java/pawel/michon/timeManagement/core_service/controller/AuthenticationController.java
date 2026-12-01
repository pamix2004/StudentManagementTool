package pawel.michon.timeManagement.core_service.controller;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import pawel.michon.timeManagement.core_service.dto.AccountActivationStatus;
import pawel.michon.timeManagement.core_service.dto.ActivateAccountDto;
import pawel.michon.timeManagement.core_service.dto.LoginDto;
import pawel.michon.timeManagement.core_service.exception.InvalidPasswordException;
import pawel.michon.timeManagement.core_service.service.AuthenticationService;

@RestController
public class AuthenticationController {

    @Autowired
    AuthenticationService authenticationService;

    /**
     * 200 with tokens, 401 for an unknown email or a wrong password, 403 when the account is not activated yet
     * */
    @PostMapping(value = "/core-service/login", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LoginDto> login(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){
        LoginDto loginDto = authenticationService.login(email, unhashedPassword);
        return new ResponseEntity<>(loginDto, HttpStatus.OK);
    }

    /**
     * Always 200 with an empty body, whether the email was registered before or not, so the answer can't be used
     * to find out which emails have an account. What is sent to the email address is described in AuthenticationService.
     * 422 when the password is too weak, which depends only on the password.
     * */
    @PostMapping("/core-service/register")
    public ResponseEntity<String> register(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){
        try{
            authenticationService.register(email, unhashedPassword);
        } catch (InvalidPasswordException e) {
            return new ResponseEntity<>("Password is too weak",HttpStatus.UNPROCESSABLE_CONTENT);
        }
        return new ResponseEntity<>(HttpStatus.OK);
    }

    /**
     * Sends a password reset link if the email has an account. Public endpoint, always 200 with an empty body.
     * */
    @PostMapping("/core-service/forgotPassword")
    public ResponseEntity<Void> forgotPassword(@RequestParam("email") String email){
        authenticationService.forgotPassword(email);
        return new ResponseEntity<>(HttpStatus.OK);
    }

    /**
     * Sets a new password from the reset link token, this also activates the account. Public endpoint.
     * 200 on success, 400 {"message": "..."} when the link is invalid, expired or already used, 422 when the password is too weak
     * */
    @PostMapping("/core-service/resetPassword")
    public ResponseEntity<String> resetPassword(@RequestParam("token") String token, @RequestParam("password") String unhashedPassword){
        try{
            authenticationService.resetPassword(token, unhashedPassword);
        } catch (InvalidPasswordException e) {
            return new ResponseEntity<>("Password is too weak",HttpStatus.UNPROCESSABLE_CONTENT);
        }
        return new ResponseEntity<>(HttpStatus.OK);
    }


    /**
     * This function exchanges a refresh token for a new access token and a new refresh token, only for an activated account.
     * */
    @PostMapping(value = "/core-service/refreshJwtToken", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LoginDto> refreshJwtToken(@RequestParam("refresh_token") String refreshToken){
        LoginDto loginDto = authenticationService.refreshJwtToken(refreshToken);
        return new ResponseEntity<>(loginDto, HttpStatus.OK);
    }

    /**
     * Revokes the refresh token of the session that logs out. Public in the gateway, because the access token
     * may already be expired, owning the refresh token is enough. Always 204, also for an unknown token.
     * */
    @PostMapping("/core-service/logout")
    public ResponseEntity<Void> logout(@RequestParam("refresh_token") String refreshToken){
        authenticationService.logout(refreshToken);
        return ResponseEntity.noContent().build();
    }

    /**
     * Activates the account from the activation link token. Public endpoint, the user does not have to be logged in.
     * 200 {"status": "ACTIVATED"} or {"status": "ALREADY_ACTIVATED"}, 400 when the link is invalid or expired
     * */
    @PostMapping(value = "/core-service/activateAccount", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ActivateAccountDto> activateAccount(@RequestParam("token") String token){
        AccountActivationStatus status = authenticationService.activateAccount(token);
        return new ResponseEntity<>(new ActivateAccountDto(status), HttpStatus.OK);
    }

}
