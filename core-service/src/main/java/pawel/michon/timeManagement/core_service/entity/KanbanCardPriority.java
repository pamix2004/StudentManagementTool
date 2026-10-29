package pawel.michon.timeManagement.core_service.entity;

//Lowercase on purpose: names must match the MySQL ENUM('low', 'medium', 'high') values exactly,
//because the table uses a case-sensitive collation
public enum KanbanCardPriority {
    low,
    medium,
    high
}
