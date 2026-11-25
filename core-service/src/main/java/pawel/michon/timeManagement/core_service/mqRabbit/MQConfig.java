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

    //helper-service puts a push token here when Expo says the device is no longer registered, core-service deletes it.
    //Must match MQConfig.INVALID_PUSH_TOKEN_QUEUE in helper-service
    public static final String INVALID_PUSH_TOKEN_QUEUE = "q.core-service.invalid-push-tokens";

    @Bean
    public Queue helperQueue(){
        return new Queue(HELPER_QUEUE);
    }

    @Bean
    public Queue invalidPushTokenQueue(){
        return new Queue(INVALID_PUSH_TOKEN_QUEUE);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
