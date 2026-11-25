package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    @Value("${app.secretKey}")
    private String secretKey;


    @GetMapping("/core-service/test")
    public ResponseEntity<String> test(){
        System.out.println("Someone hit /core-service/test");
        System.out.println("Someone hit /core-service/test");
        return new ResponseEntity<>("It is a content of /test returned by the backend",HttpStatus.OK);
    }
    @GetMapping("/core-service/testForAuthenticatedUsers")
    public ResponseEntity<String> testForAuthenticatedUsers(@RequestHeader HttpHeaders headers){
        String answer = headers.toSingleValueMap().toString();
//        String answer = "It is user with id of"+headers.get("x-user-id");
        System.out.println(answer);
        return new ResponseEntity<>("It is a content of /testForAuthenticatedUsers returned by the backend, it is for authenticated users only", HttpStatus.OK);
    }
}
