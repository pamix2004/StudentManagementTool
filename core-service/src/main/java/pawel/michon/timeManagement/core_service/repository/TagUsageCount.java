package pawel.michon.timeManagement.core_service.repository;

//One row of a "how many times is each tag used" query. Spring fills it from the aliases tagId and usageCount
public interface TagUsageCount {
    Long getTagId();

    Long getUsageCount();
}
