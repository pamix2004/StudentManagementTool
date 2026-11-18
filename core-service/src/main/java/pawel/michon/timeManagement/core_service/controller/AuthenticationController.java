package pawel.michon.timeManagement.core_service.controller;


import jakarta.ws.rs.core.SecurityContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.web.bind.annotation.*;

import pawel.michon.timeManagement.core_service.dto.AccountActivationStatus;
import pawel.michon.timeManagement.core_service.dto.ActivateAccountDto;
import pawel.michon.timeManagement.core_service.dto.LoginDto;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.exception.InvalidPasswordException;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import pawel.michon.timeManagement.core_service.service.AuthenticationService;
import pawel.michon.timeManagement.core_service.util.JwtService;
import pawel.michon.timeManagement.core_service.util.PasswordEnforcer;

import java.util.Optional;

@RestController
public class AuthenticationController {

    @Autowired
    UserRepository userRepository;

    @Autowired
    PasswordEnforcer passwordEnforcer;

    @Value("${app.secretKey}")
    private String secretKey;

    @Autowired
    JwtService jwtService;

    @Autowired
    AuthenticationService authenticationService;

    @PostMapping(value = "/core-service/login", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LoginDto> login(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){
        LoginDto loginDto = authenticationService.login(email, unhashedPassword);
        return new ResponseEntity<>(loginDto, HttpStatus.OK);
    }

    @PostMapping("/core-service/register")
    public ResponseEntity<String> register(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){

        //if user already exists and has activated their account we should return wrong response

        Optional<User> user = userRepository.findByEmail(email);
        if(user.isPresent() && user.get().getVerified()){
            return new ResponseEntity<>("Account with this email is already active",HttpStatus.CONFLICT);
        }

        //do some basic passwrod checking, if it is wrong we should return wrong response
        try{
            passwordEnforcer.checkPasswordStrength(unhashedPassword);
        } catch (InvalidPasswordException e) {
            return new ResponseEntity<>("Password is too weak",HttpStatus.UNPROCESSABLE_CONTENT);
        }




        //up to this point password is accepted  so we can act on a database
        //let's hash password and save it locally
        String pw_hash = BCrypt.hashpw(unhashedPassword, BCrypt.gensalt(12));


        //if a user already exists we can modify password column, if they don't exist we can add brand new row

        if(user.isPresent()){
            user.get().setPassword(pw_hash);
            userRepository.save(user.get());
        }

        else{
            User newUser = new User();
            newUser.setEmail(email);
            newUser.setPassword(pw_hash);
            newUser.setVerified(false);
            userRepository.save(newUser);
        }
        return new ResponseEntity<>(HttpStatus.OK);
    }


    /**
     * This function exchanges a refresh token for a new access token and a new refresh token, for any user, active or not.
     * The new token's is_activated claim is read from the database, so it reflects the current account status
     * */
    @PostMapping(value = "/core-service/refreshJwtToken", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LoginDto> refreshJwtToken(@RequestParam("refresh_token") String refreshToken){
        LoginDto loginDto = authenticationService.refreshJwtToken(refreshToken);
        return new ResponseEntity<>(loginDto, HttpStatus.OK);
    }

    @PostMapping("/core-service/sendActivationMail")
    public ResponseEntity<String> sendActivationMail(@RequestHeader("x-user-id") Integer userId){
        authenticationService.sendActivationMail(userId);
        return new ResponseEntity<>(HttpStatus.OK);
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
