package pawel.michon.timeManagement.core_service.mqRabbit;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.codec.json.JacksonJsonEncoder;

@Configuration
public class MQConfig {

    public static final String EMAIL_QUEUE = "q.email";

    @Bean
    public Queue emailQueue(){
        return new Queue(EMAIL_QUEUE);
    }






    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }



}
