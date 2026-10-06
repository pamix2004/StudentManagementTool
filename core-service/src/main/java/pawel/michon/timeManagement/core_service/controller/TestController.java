package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {
    @GetMapping("/core-service/test")
    public ResponseEntity<String> test(){
        return new ResponseEntity<>("xd", HttpStatus.OK);
    }
}
