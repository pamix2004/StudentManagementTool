package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.TagDto;
import pawel.michon.timeManagement.core_service.entity.Tag;

@Component
public class TagMapper {
    public TagDto toDto(Tag tag){
        TagDto tagDto = new TagDto(tag.getId(),tag.getName());
        return tagDto;
    }
}
