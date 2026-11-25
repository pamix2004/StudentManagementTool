package pawel.michon.timeManagement.helper_service;

import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MQConfig {

    //Must match MQConfig.HELPER_QUEUE in core-service
    public static final String HELPER_QUEUE = "q.helper-service";

    //Tokens rejected by Expo with DeviceNotRegistered go back to core-service, which owns the token table.
    //Must match MQConfig.INVALID_PUSH_TOKEN_QUEUE in core-service
    public static final String INVALID_PUSH_TOKEN_QUEUE = "q.core-service.invalid-push-tokens";

    //Declared here too, so helper-service can start before core-service has created the queue
    @Bean
    public Queue helperQueue() {
        return new Queue(HELPER_QUEUE);
    }

    //Declared here too, so a message sent while core-service is not running yet waits in the queue
    @Bean
    public Queue invalidPushTokenQueue() {
        return new Queue(INVALID_PUSH_TOKEN_QUEUE);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
