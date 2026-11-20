package pawel.michon.timeManagement.core_service.dto;

public record EmailDto(String type,String destination_mail, String body) implements MqMessageDetails {
}
