package pawel.michon.timeManagement.core_service.mqRabbit;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MQConfig {

    //Single queue for everything helper-service does, MqMessage.type tells the messages apart.
    //Must match MQConfig.HELPER_QUEUE in helper-service
    public static final String HELPER_QUEUE = "q.helper-service";

    @Bean
    public Queue helperQueue(){
        return new Queue(HELPER_QUEUE);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
