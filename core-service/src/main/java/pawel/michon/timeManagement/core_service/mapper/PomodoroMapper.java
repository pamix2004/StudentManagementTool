package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.PomodoroDto;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimer;

@Component
public class PomodoroMapper {
    public PomodoroDto toDto(PomodoroTimer timer) {
        return new PomodoroDto(timer.getKind(), timer.getStatus(), timer.getExpiresAt(), timer.getRemainingMs());
    }
}
