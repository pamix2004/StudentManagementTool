package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCrypt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.repository.UserRepository;

@RestController
public class AuthenticationController {

    @Autowired
    UserRepository userRepository;

    @PostMapping("/core-service/login")
    public ResponseEntity<String> login(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){
        String pw_hash = BCrypt.hashpw(unhashedPassword, BCrypt.gensalt(12));
        System.out.println("Unhashed password: "+unhashedPassword);

        //cmp hashed and unhashed password, if boolean is true you can generate jwt token



        return new ResponseEntity<>(HttpStatus.OK);
    }

    @PostMapping("/core-service/register")
    public ResponseEntity<String> register(@RequestParam("email") String email, @RequestParam("password") String unhashedPassword){



        //if user already exists and has activated their account we should return wrong response

        //do some basic passwrod checking, if it is wrong we should return wrong response

        //up to this point password is accepted  so we can act on a database

        //let's hash password and save it locally

        //if a user already exists we can modify password column, if they don't exist we can add brand new row


        if (userRepository.existsByEmail(email)) {
            System.out.println("User with email " + email + " exists");
        } else {
            System.out.println( "User with email " + email + " does not exist");
        }



        String pw_hash = BCrypt.hashpw(unhashedPassword, BCrypt.gensalt(12));
        System.out.println("Unhashed password: "+unhashedPassword);
        return new ResponseEntity<>(HttpStatus.OK);
    }

}
