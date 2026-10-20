package pawel.michon.timeManagement.core_service.controller;


import jakarta.ws.rs.core.SecurityContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.web.bind.annotation.*;

import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.exception.InvalidPasswordException;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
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

    @PostMapping("/core-service/login")
    public ResponseEntity<String> login(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){

        //check if user exists
        Optional<User> user = userRepository.findByEmail(email);

        //same response for unknown email and wrong password, so nobody can probe which emails are registered
        if(user.isEmpty()){
            return new ResponseEntity<>("Invalid email or password", HttpStatus.UNAUTHORIZED);
        }

        String storedHash = user.get().getPassword();

        //BCrypt.checkpw reads the salt from the stored hash, hashes the given password with it and compares
        if(storedHash == null || !BCrypt.checkpw(unhashedPassword, storedHash)){
            return new ResponseEntity<>("Invalid email or password", HttpStatus.UNAUTHORIZED);
        }

        //credentials are valid, generate a token valid for 1 hour with sub = user id and is_activated from the database
        String token = jwtService.generateToken(user.get(),1);
        return new ResponseEntity<>(token, HttpStatus.OK);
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
     * This function refreshes token if and only if user has their account active, otherwise it returns
     * */
    @GetMapping("/core-service/refreshJwtToken")
    public ResponseEntity<String> refreshJwtToken(@RequestHeader("x-user-id") String userId){

        Optional<User> user = userRepository.findById(Integer.valueOf(userId));
        if(user.isPresent()&&user.get().getVerified()){
            String token = jwtService.generateToken(user.get(),1);
            return new ResponseEntity<>(token, HttpStatus.OK);
        }


        return new ResponseEntity<>("User wants to refresh token, but only verified users can do that, they are NOT verified", HttpStatus.FORBIDDEN);
    }

}
