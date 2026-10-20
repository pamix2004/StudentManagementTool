package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // matches AUTO_INCREMENT
    private Integer id;

    @Column(nullable = false, unique = true, length = 512)
    private String email;

    @Column(nullable = false)
    private Boolean verified = false;

    @Column(nullable = false)
    private String password;

    public User() {} // JPA requires an empty constructor

    public Integer getId() { return id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Boolean getVerified() { return verified; }
    public void setVerified(Boolean verified) { this.verified = verified; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }


}